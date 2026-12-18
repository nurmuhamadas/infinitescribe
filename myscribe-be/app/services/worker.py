import asyncio
import contextlib
import logging
import threading
from pathlib import Path
from uuid import UUID

from sqlalchemy import delete, select, update
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.models.file import File
from app.models.segment import Segment
from app.schemas.file import FileLanguage, FileStatus, FileStatusEvent
from app.schemas.system import TranscriptionModel
from app.services.file_events import FileEventBroker
from app.services.transcription import (
    TranscribedSegment,
    TranscriptionCancelledError,
    TranscriptionRunner,
)

logger = logging.getLogger(__name__)

INTERRUPTED_BY_RESTART_MESSAGE = "Interrupted by server restart"


def _compute_progress_percent(end_seconds: float, duration_seconds: float) -> int:
    if duration_seconds <= 0:
        return 0
    return max(0, min(100, int((end_seconds / duration_seconds) * 100)))


class TranscriptionWorker:
    """In-process sequential background worker for transcribing queued Files."""

    def __init__(
        self,
        *,
        session_factory: async_sessionmaker[AsyncSession],
        storage_dir: Path,
        runner: TranscriptionRunner,
        event_broker: FileEventBroker | None = None,
    ) -> None:
        self._session_factory = session_factory
        self._storage_dir = storage_dir
        self._runner = runner
        self._event_broker = event_broker
        self._queue: asyncio.Queue[UUID] = asyncio.Queue()
        self._queued_ids: set[UUID] = set()
        self._task: asyncio.Task[None] | None = None
        self._current_file_id: UUID | None = None
        self._current_cancel_event: threading.Event | None = None

    async def start(self) -> None:
        """Recover interrupted/queued Files from PostgreSQL and start the worker loop."""
        async with self._session_factory() as session:
            await session.execute(
                update(File)
                .where(File.status == FileStatus.PROCESSING.value)
                .values(
                    status=FileStatus.FAILED.value,
                    error_message=INTERRUPTED_BY_RESTART_MESSAGE,
                )
            )
            queued_ids = list(
                await session.scalars(
                    select(File.id)
                    .where(File.status == FileStatus.QUEUED.value)
                    .order_by(File.created_at.asc(), File.id.asc())
                )
            )
            await session.commit()

        for file_id in queued_ids:
            self.enqueue(file_id)

        self._task = asyncio.create_task(self._run_loop(), name="transcription-worker")

    async def stop(self) -> None:
        """Cancel any in-flight job and stop the worker loop."""
        if self._current_file_id is not None:
            self.cancel(self._current_file_id)
        if self._task is not None:
            self._task.cancel()
            with contextlib.suppress(asyncio.CancelledError):
                await self._task
            self._task = None

    def enqueue(self, file_id: UUID) -> None:
        """Queue a File ID for sequential transcription if not already queued."""
        if file_id in self._queued_ids:
            return
        self._queued_ids.add(file_id)
        self._queue.put_nowait(file_id)

    def cancel(self, file_id: UUID) -> bool:
        """Signal cancellation for an in-flight transcription job, if active."""
        if self._current_file_id == file_id and self._current_cancel_event is not None:
            self._current_cancel_event.set()
            return True
        return False

    async def _run_loop(self) -> None:
        while True:
            file_id = await self._queue.get()
            self._queued_ids.discard(file_id)
            try:
                await self._process_file(file_id)
            except asyncio.CancelledError:
                raise
            except Exception:
                logger.exception("Unhandled error while processing file %s", file_id)
            finally:
                self._queue.task_done()

    def _publish_event(
        self,
        *,
        file_id: UUID,
        project_id: UUID,
        folder_id: UUID | None,
        status: FileStatus,
        progress_percent: int,
        error_message: str | None = None,
    ) -> None:
        if self._event_broker is None:
            return
        self._event_broker.publish(
            FileStatusEvent(
                file_id=file_id,
                project_id=project_id,
                folder_id=folder_id,
                status=status,
                progress_percent=progress_percent,
                error_message=error_message,
            )
        )

    async def _update_progress(
        self,
        file_id: UUID,
        *,
        project_id: UUID,
        folder_id: UUID | None,
        progress_percent: int,
    ) -> None:
        async with self._session_factory() as session:
            await session.execute(
                update(File)
                .where(File.id == file_id, File.status == FileStatus.PROCESSING.value)
                .values(progress_percent=progress_percent)
            )
            await session.commit()
        self._publish_event(
            file_id=file_id,
            project_id=project_id,
            folder_id=folder_id,
            status=FileStatus.PROCESSING,
            progress_percent=progress_percent,
        )

    async def _mark_failed(self, file_id: UUID, error_message: str) -> None:
        async with self._session_factory() as session:
            file_record = await session.get(File, file_id)
            if file_record is None:
                return
            file_record.status = FileStatus.FAILED.value
            file_record.error_message = error_message
            project_id = file_record.project_id
            folder_id = file_record.folder_id
            progress_percent = file_record.progress_percent
            await session.commit()
        self._publish_event(
            file_id=file_id,
            project_id=project_id,
            folder_id=folder_id,
            status=FileStatus.FAILED,
            progress_percent=progress_percent,
            error_message=error_message,
        )

    async def _persist_completion(
        self,
        file_id: UUID,
        segments: list[TranscribedSegment],
    ) -> None:
        async with self._session_factory() as session:
            file_record = await session.get(File, file_id)
            if file_record is None:
                return
            await session.execute(delete(Segment).where(Segment.file_id == file_id))
            session.add_all(
                [
                    Segment(
                        file_id=file_id,
                        position=seg.position,
                        start_seconds=seg.start_seconds,
                        end_seconds=seg.end_seconds,
                        text=seg.text,
                        is_edited=False,
                        words=[word.to_dict() for word in seg.words],
                    )
                    for seg in segments
                ]
            )
            file_record.status = FileStatus.COMPLETED.value
            file_record.progress_percent = 100
            file_record.error_message = None
            project_id = file_record.project_id
            folder_id = file_record.folder_id
            await session.commit()
        self._publish_event(
            file_id=file_id,
            project_id=project_id,
            folder_id=folder_id,
            status=FileStatus.COMPLETED,
            progress_percent=100,
        )

    async def _process_file(self, file_id: UUID) -> None:
        async with self._session_factory() as session:
            file_record = await session.get(File, file_id)
            if file_record is None or file_record.status != FileStatus.QUEUED.value:
                return
            file_record.status = FileStatus.PROCESSING.value
            file_record.progress_percent = 0
            file_record.error_message = None
            await session.commit()

            project_id = file_record.project_id
            folder_id = file_record.folder_id
            audio_path = self._storage_dir / file_record.storage_key
            language = FileLanguage(file_record.language)
            model_name = TranscriptionModel(file_record.model_name)
            duration_seconds = file_record.duration_seconds

        self._publish_event(
            file_id=file_id,
            project_id=project_id,
            folder_id=folder_id,
            status=FileStatus.PROCESSING,
            progress_percent=0,
        )

        cancel_event = threading.Event()
        self._current_file_id = file_id
        self._current_cancel_event = cancel_event
        loop = asyncio.get_running_loop()
        last_progress = 0

        def on_segment(segment: TranscribedSegment) -> None:
            nonlocal last_progress
            if cancel_event.is_set():
                return
            progress = _compute_progress_percent(segment.end_seconds, duration_seconds)
            if progress > last_progress:
                last_progress = progress
                future = asyncio.run_coroutine_threadsafe(
                    self._update_progress(
                        file_id,
                        project_id=project_id,
                        folder_id=folder_id,
                        progress_percent=progress,
                    ),
                    loop,
                )
                future.result()

        try:
            segments = await asyncio.to_thread(
                self._runner.transcribe,
                audio_path,
                language=language,
                model_name=model_name,
                on_segment=on_segment,
                is_cancelled=cancel_event.is_set,
            )
            if cancel_event.is_set():
                return
            await self._persist_completion(file_id, segments)
        except TranscriptionCancelledError:
            return
        except Exception as exc:
            if cancel_event.is_set():
                return
            message = str(exc).strip() or exc.__class__.__name__
            await self._mark_failed(file_id, message)
        finally:
            self._current_file_id = None
            self._current_cancel_event = None
