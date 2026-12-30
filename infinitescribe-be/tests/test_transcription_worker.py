import asyncio
import errno
import logging
import threading
from collections.abc import AsyncIterator, Callable
from contextlib import asynccontextmanager
from pathlib import Path
from uuid import UUID

import av.error
import pytest
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient
from huggingface_hub.errors import LocalEntryNotFoundError
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, async_sessionmaker

from infinitescribe.core.config import Settings
from infinitescribe.dependencies import get_media_probe, get_model_cache_inspector
from infinitescribe.main import create_app
from infinitescribe.models.file import File
from infinitescribe.models.project import Project
from infinitescribe.models.segment import Segment
from infinitescribe.schemas.file import FileLanguage, FileStatus, FileStatusEvent
from infinitescribe.schemas.system import TranscriptionModel
from infinitescribe.services.media import InvalidMediaError
from infinitescribe.services.transcription import (
    TranscribedSegment,
    TranscribedWord,
    TranscriptionCancelledError,
)
from tests.support import assert_exception_logged, capture_logger_errors
from tests.test_files import StubMediaProbe, StubModelCacheInspector

pytestmark = pytest.mark.database

PROJECTS_PATH = "/api/v1/projects"


class FakeTranscriptionRunner:
    """Deterministic TranscriptionRunner for worker integration tests."""

    def __init__(self, segments: list[TranscribedSegment] | None = None) -> None:
        self._segments = segments if segments is not None else []
        self.calls: list[tuple[Path, FileLanguage, TranscriptionModel]] = []

    def transcribe(
        self,
        audio_path: Path,
        *,
        language: FileLanguage,
        model_name: TranscriptionModel,
        on_segment: Callable[[TranscribedSegment], None] | None = None,
        is_cancelled: Callable[[], bool] | None = None,
    ) -> list[TranscribedSegment]:
        self.calls.append((audio_path, language, model_name))
        results: list[TranscribedSegment] = []
        for segment in self._segments:
            if is_cancelled is not None and is_cancelled():
                break
            results.append(segment)
            if on_segment is not None:
                on_segment(segment)
        return results


def _build_worker_app(
    database_settings: Settings,
    db_engine: AsyncEngine,
    *,
    storage_dir: Path,
    runner: FakeTranscriptionRunner,
    duration_seconds: float = 10.0,
) -> FastAPI:
    settings = Settings(
        data_dir=database_settings.data_dir,
        database_url=database_settings.database_url,
        storage_dir=storage_dir,
    )
    app = create_app(settings, transcription_runner=runner)
    app.state.session_factory = async_sessionmaker(db_engine)
    app.dependency_overrides[get_media_probe] = lambda: StubMediaProbe(
        duration_seconds=duration_seconds
    )
    app.dependency_overrides[get_model_cache_inspector] = lambda: StubModelCacheInspector()
    return app


async def _create_project(session: AsyncSession, name: str = "Interview") -> Project:
    project = Project(name=name)
    session.add(project)
    await session.commit()
    await session.refresh(project)
    return project


async def _wait_for_file_status(
    client: AsyncClient,
    project_id: UUID,
    file_id: str,
    expected_statuses: set[str],
    *,
    timeout_seconds: float = 5.0,
) -> dict[str, object]:
    deadline = asyncio.get_running_loop().time() + timeout_seconds
    while asyncio.get_running_loop().time() < deadline:
        response = await client.get(f"{PROJECTS_PATH}/{project_id}/files")
        assert response.status_code == 200
        for item in response.json():
            if item["id"] == file_id and item["status"] in expected_statuses:
                return dict(item)
        await asyncio.sleep(0.02)
    msg = f"Timed out waiting for file {file_id} to reach {expected_statuses}"
    raise TimeoutError(msg)


def _drain_published_events(
    event_queue: asyncio.Queue[FileStatusEvent | None],
) -> list[FileStatusEvent]:
    events: list[FileStatusEvent] = []
    while not event_queue.empty():
        event = event_queue.get_nowait()
        if event is not None:
            events.append(event)
    return events


async def test_worker_processes_queued_file_and_persists_segments_and_words(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
) -> None:
    project = await _create_project(db_session)
    segments = [
        TranscribedSegment(
            position=0,
            start_seconds=0.0,
            end_seconds=4.0,
            text="Hello world.",
            words=[
                TranscribedWord(word="Hello", start=0.0, end=1.5),
                TranscribedWord(word=" world.", start=1.6, end=4.0),
            ],
        ),
        TranscribedSegment(
            position=1,
            start_seconds=4.5,
            end_seconds=10.0,
            text="Testing one two.",
            words=[
                TranscribedWord(word="Testing", start=4.5, end=6.0),
                TranscribedWord(word=" one", start=6.1, end=7.5),
                TranscribedWord(word=" two.", start=7.6, end=10.0),
            ],
        ),
    ]
    runner = FakeTranscriptionRunner(segments=segments)
    app = _build_worker_app(
        database_settings,
        db_engine,
        storage_dir=tmp_path / "media",
        runner=runner,
        duration_seconds=10.0,
    )

    async with (
        app.router.lifespan_context(app),
        AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as client,
    ):
        upload = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files",
            data={"language": "en", "model_name": "base"},
            files={"file": ("clip.mp3", b"audio-bytes", "audio/mpeg")},
        )
        assert upload.status_code == 201
        file_id = upload.json()["id"]

        completed = await _wait_for_file_status(client, project.id, file_id, {"completed"})
        assert completed["progress_percent"] == 100
        assert completed["error_message"] is None

    stored_segments = list(
        await db_session.scalars(
            select(Segment).where(Segment.file_id == UUID(file_id)).order_by(Segment.position.asc())
        )
    )
    assert len(stored_segments) == 2
    assert stored_segments[0].position == 0
    assert stored_segments[0].start_seconds == 0.0
    assert stored_segments[0].end_seconds == 4.0
    assert stored_segments[0].text == "Hello world."
    assert stored_segments[0].is_edited is False
    assert stored_segments[0].words == [
        {"word": "Hello", "start": 0.0, "end": 1.5},
        {"word": " world.", "start": 1.6, "end": 4.0},
    ]
    assert stored_segments[1].position == 1
    assert stored_segments[1].text == "Testing one two."


async def test_worker_runs_jobs_sequentially_and_updates_progress_in_flight(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
) -> None:
    project = await _create_project(db_session)
    first_mid_segment_emitted = threading.Event()
    release_first_job = threading.Event()
    active_jobs = 0
    max_concurrent_jobs = 0
    lock = threading.Lock()

    class SequentialCheckingRunner:
        def transcribe(
            self,
            audio_path: Path,
            *,
            language: FileLanguage,  # noqa: ARG002
            model_name: TranscriptionModel,  # noqa: ARG002
            on_segment: Callable[[TranscribedSegment], None] | None = None,
            is_cancelled: Callable[[], bool] | None = None,  # noqa: ARG002
        ) -> list[TranscribedSegment]:
            nonlocal active_jobs, max_concurrent_jobs
            with lock:
                active_jobs += 1
                max_concurrent_jobs = max(max_concurrent_jobs, active_jobs)
            try:
                seg1 = TranscribedSegment(
                    position=0,
                    start_seconds=0.0,
                    end_seconds=5.0,
                    text=f"First half of {audio_path.name}",
                    words=[TranscribedWord(word="First", start=0.0, end=5.0)],
                )
                if on_segment is not None:
                    on_segment(seg1)
                if not first_mid_segment_emitted.is_set():
                    first_mid_segment_emitted.set()
                    assert release_first_job.wait(timeout=5.0)
                seg2 = TranscribedSegment(
                    position=1,
                    start_seconds=5.0,
                    end_seconds=10.0,
                    text="Second half",
                    words=[TranscribedWord(word="Second", start=5.0, end=10.0)],
                )
                if on_segment is not None:
                    on_segment(seg2)
                return [seg1, seg2]
            finally:
                with lock:
                    active_jobs -= 1

    app = _build_worker_app(
        database_settings,
        db_engine,
        storage_dir=tmp_path / "media",
        runner=SequentialCheckingRunner(),  # type: ignore[arg-type]
        duration_seconds=10.0,
    )

    async with (
        app.router.lifespan_context(app),
        AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as client,
    ):
        first = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files",
            data={"language": "en", "model_name": "base"},
            files={"file": ("first.mp3", b"audio-1", "audio/mpeg")},
        )
        second = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files",
            data={"language": "en", "model_name": "base"},
            files={"file": ("second.mp3", b"audio-2", "audio/mpeg")},
        )
        assert first.status_code == 201
        assert second.status_code == 201
        first_id = first.json()["id"]
        second_id = second.json()["id"]

        assert await asyncio.to_thread(first_mid_segment_emitted.wait, 5.0)
        mid_list = await client.get(f"{PROJECTS_PATH}/{project.id}/files")
        by_id = {item["id"]: item for item in mid_list.json()}
        assert by_id[first_id]["status"] == "processing"
        assert by_id[first_id]["progress_percent"] == 50
        assert by_id[second_id]["status"] == "queued"

        release_first_job.set()
        await _wait_for_file_status(client, project.id, first_id, {"completed"})
        await _wait_for_file_status(client, project.id, second_id, {"completed"})

    assert max_concurrent_jobs == 1


async def test_worker_marks_file_failed_with_error_message_on_runner_error(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
) -> None:
    project = await _create_project(db_session)

    class FailingRunner:
        def transcribe(
            self,
            audio_path: Path,  # noqa: ARG002
            *,
            language: FileLanguage,  # noqa: ARG002
            model_name: TranscriptionModel,  # noqa: ARG002
            on_segment: Callable[[TranscribedSegment], None] | None = None,  # noqa: ARG002
            is_cancelled: Callable[[], bool] | None = None,  # noqa: ARG002
        ) -> list[TranscribedSegment]:
            msg = "Model decode failed"
            raise RuntimeError(msg)

    app = _build_worker_app(
        database_settings,
        db_engine,
        storage_dir=tmp_path / "media",
        runner=FailingRunner(),  # type: ignore[arg-type]
    )

    async with (
        app.router.lifespan_context(app),
        AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as client,
    ):
        upload = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files",
            data={"language": "en", "model_name": "base"},
            files={"file": ("broken.mp3", b"audio-bytes", "audio/mpeg")},
        )
        assert upload.status_code == 201
        file_id = upload.json()["id"]

        failed = await _wait_for_file_status(client, project.id, file_id, {"failed"})
        assert failed["error_code"] == "TRANSCRIPTION_FAILED"
        error_message = failed["error_message"]
        assert isinstance(error_message, str)
        assert "unexpected error" in error_message.lower()
        assert "Model decode failed" not in error_message

    segments = list(
        await db_session.scalars(select(Segment).where(Segment.file_id == UUID(file_id)))
    )
    assert segments == []


@pytest.mark.parametrize(
    ("exc", "expected_fragments", "forbidden_fragments"),
    [
        (
            RuntimeError("Library cublas64_12.dll is not found or cannot be loaded."),
            ("cuda", "settings"),
            ("cublas64_12.dll",),
        ),
        (
            RuntimeError("Library libcudnn_ops.so.9 is not found or cannot be loaded."),
            ("cuda", "settings"),
            ("libcudnn_ops.so.9",),
        ),
        (
            RuntimeError("CUDA failed with error out of memory"),
            ("memory",),
            ("CUDA failed with error",),
        ),
        (
            InvalidMediaError("Could not decode /var/storage/secret/corrupt.mp3"),
            ("decode", "corrupted"),
            ("/var/storage/secret/corrupt.mp3",),
        ),
        (
            av.error.InvalidDataError(1094995529, "Invalid data found when processing input"),
            ("decode", "corrupted"),
            ("1094995529", "Invalid data found when processing input"),
        ),
        (
            LocalEntryNotFoundError(
                "Cannot find the requested files in the cached path /root/.cache/hf"
            ),
            ("transcription model", "settings"),
            ("/root/.cache/hf", "LocalEntryNotFoundError"),
        ),
        (
            OSError(errno.ENOSPC, "No space left on device", "/var/lib/infinitescribe/data.db"),
            ("disk space",),
            ("/var/lib/infinitescribe/data.db", "ENOSPC"),
        ),
        (
            PermissionError(errno.EACCES, "Permission denied", "/root/storage/audio.mp3"),
            ("permission",),
            ("/root/storage/audio.mp3", "EACCES"),
        ),
        (
            RuntimeError("Traceback internal /home/user/storage/clip.mp3 Request ID: Root=1-xyz"),
            ("unexpected error",),
            ("Traceback", "/home/user/storage/clip.mp3", "Root=1-xyz"),
        ),
    ],
)
async def test_worker_sanitizes_error_messages_and_logs_exception(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
    caplog: pytest.LogCaptureFixture,
    exc: Exception,
    expected_fragments: tuple[str, ...],
    forbidden_fragments: tuple[str, ...],
) -> None:
    project = await _create_project(db_session)

    class RaisingRunner:
        def transcribe(
            self,
            audio_path: Path,  # noqa: ARG002
            *,
            language: FileLanguage,  # noqa: ARG002
            model_name: TranscriptionModel,  # noqa: ARG002
            on_segment: Callable[[TranscribedSegment], None] | None = None,  # noqa: ARG002
            is_cancelled: Callable[[], bool] | None = None,  # noqa: ARG002
        ) -> list[TranscribedSegment]:
            raise exc

    app = _build_worker_app(
        database_settings,
        db_engine,
        storage_dir=tmp_path / "media",
        runner=RaisingRunner(),  # type: ignore[arg-type]
    )

    async with (
        app.router.lifespan_context(app),
        AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as client,
    ):
        with capture_logger_errors("infinitescribe.services.worker", caplog):
            upload = await client.post(
                f"{PROJECTS_PATH}/{project.id}/files",
                data={"language": "en", "model_name": "base"},
                files={"file": ("broken.mp3", b"audio-bytes", "audio/mpeg")},
            )
            assert upload.status_code == 201
            file_id = upload.json()["id"]

            failed = await _wait_for_file_status(client, project.id, file_id, {"failed"})

        error_message = failed["error_message"]
        assert isinstance(error_message, str)
        for fragment in expected_fragments:
            assert fragment in error_message.lower()
        for forbidden in forbidden_fragments:
            assert forbidden not in error_message

    assert_exception_logged(caplog, exc)


async def test_worker_cancellation_hook_stops_inflight_job_without_completing(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
) -> None:
    project = await _create_project(db_session)
    started = threading.Event()
    observed_cancel = threading.Event()

    class CancellableRunner:
        def transcribe(
            self,
            audio_path: Path,  # noqa: ARG002
            *,
            language: FileLanguage,  # noqa: ARG002
            model_name: TranscriptionModel,  # noqa: ARG002
            on_segment: Callable[[TranscribedSegment], None] | None = None,  # noqa: ARG002
            is_cancelled: Callable[[], bool] | None = None,
        ) -> list[TranscribedSegment]:
            started.set()
            for _ in range(250):
                if is_cancelled is not None and is_cancelled():
                    observed_cancel.set()
                    raise TranscriptionCancelledError
                threading.Event().wait(0.02)
            return []

    app = _build_worker_app(
        database_settings,
        db_engine,
        storage_dir=tmp_path / "media",
        runner=CancellableRunner(),  # type: ignore[arg-type]
    )

    async with (
        app.router.lifespan_context(app),
        AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as client,
    ):
        upload = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files",
            data={"language": "en", "model_name": "base"},
            files={"file": ("cancel.mp3", b"audio-bytes", "audio/mpeg")},
        )
        assert upload.status_code == 201
        file_id = UUID(upload.json()["id"])

        assert await asyncio.to_thread(started.wait, 5.0)
        assert app.state.transcription_worker.cancel(file_id) is True
        assert await asyncio.to_thread(observed_cancel.wait, 5.0)

    segments = list(await db_session.scalars(select(Segment).where(Segment.file_id == file_id)))
    assert segments == []


async def test_startup_recovery_fails_processing_and_resumes_queued_files(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
) -> None:
    project = await _create_project(db_session)
    storage_dir = tmp_path / "media"
    storage_dir.mkdir(parents=True, exist_ok=True)
    (storage_dir / "queued-key").write_bytes(b"queued-audio")
    (storage_dir / "processing-key").write_bytes(b"processing-audio")

    processing_file = File(
        project_id=project.id,
        name="interrupted.mp3",
        original_filename="interrupted.mp3",
        mime_type="audio/mpeg",
        size_bytes=16,
        duration_seconds=10.0,
        language=FileLanguage.EN.value,
        model_name=TranscriptionModel.BASE.value,
        status=FileStatus.PROCESSING.value,
        progress_percent=40,
        storage_key="processing-key",
    )
    queued_file = File(
        project_id=project.id,
        name="pending.mp3",
        original_filename="pending.mp3",
        mime_type="audio/mpeg",
        size_bytes=12,
        duration_seconds=10.0,
        language=FileLanguage.ID.value,
        model_name=TranscriptionModel.BASE.value,
        status=FileStatus.QUEUED.value,
        progress_percent=0,
        storage_key="queued-key",
    )
    db_session.add_all([processing_file, queued_file])
    await db_session.commit()

    runner = FakeTranscriptionRunner(
        segments=[
            TranscribedSegment(
                position=0,
                start_seconds=0.0,
                end_seconds=10.0,
                text="Halo dunia",
                words=[
                    TranscribedWord(word="Halo", start=0.0, end=4.0),
                    TranscribedWord(word=" dunia", start=4.1, end=10.0),
                ],
            )
        ]
    )
    app = _build_worker_app(
        database_settings,
        db_engine,
        storage_dir=storage_dir,
        runner=runner,
    )

    async with (
        app.router.lifespan_context(app),
        AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as client,
    ):
        completed = await _wait_for_file_status(
            client, project.id, str(queued_file.id), {"completed"}
        )
        assert completed["progress_percent"] == 100

        list_response = await client.get(f"{PROJECTS_PATH}/{project.id}/files")
        by_id = {item["id"]: item for item in list_response.json()}
        assert by_id[str(processing_file.id)]["status"] == "failed"
        assert by_id[str(processing_file.id)]["error_message"] == "Interrupted by server restart"
        assert (
            by_id[str(processing_file.id)]["error_code"] == "TRANSCRIPTION_INTERRUPTED_BY_RESTART"
        )


async def test_retry_failed_file_resets_state_clears_partial_segments_and_requeues(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
) -> None:
    project = await _create_project(db_session)
    storage_dir = tmp_path / "media"
    storage_dir.mkdir(parents=True, exist_ok=True)
    (storage_dir / "retry-key").write_bytes(b"retry-audio")

    failed_file = File(
        project_id=project.id,
        name="retry.mp3",
        original_filename="retry.mp3",
        mime_type="audio/mpeg",
        size_bytes=11,
        duration_seconds=10.0,
        language=FileLanguage.EN.value,
        model_name=TranscriptionModel.BASE.value,
        status=FileStatus.FAILED.value,
        progress_percent=55,
        error_message="Transient failure",
        error_code="TRANSCRIPTION_FAILED",
        storage_key="retry-key",
    )
    db_session.add(failed_file)
    await db_session.flush()
    db_session.add(
        Segment(
            file_id=failed_file.id,
            position=0,
            start_seconds=0.0,
            end_seconds=2.0,
            text="Partial leftover",
            is_edited=False,
            words=[{"word": "Partial", "start": 0.0, "end": 2.0}],
        )
    )
    await db_session.commit()

    runner = FakeTranscriptionRunner(
        segments=[
            TranscribedSegment(
                position=0,
                start_seconds=0.0,
                end_seconds=10.0,
                text="Fresh transcript",
                words=[
                    TranscribedWord(word="Fresh", start=0.0, end=4.0),
                    TranscribedWord(word=" transcript", start=4.1, end=10.0),
                ],
            )
        ]
    )
    app = _build_worker_app(
        database_settings,
        db_engine,
        storage_dir=storage_dir,
        runner=runner,
    )

    async with (
        app.router.lifespan_context(app),
        AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as client,
    ):
        retry_response = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files/{failed_file.id}/retry"
        )
        assert retry_response.status_code == 200
        retried = retry_response.json()
        assert retried["status"] == "queued"
        assert retried["progress_percent"] == 0
        assert retried["error_message"] is None
        assert retried["error_code"] is None
        assert retried["error_params"] is None

        completed = await _wait_for_file_status(
            client, project.id, str(failed_file.id), {"completed"}
        )
        assert completed["progress_percent"] == 100

    segments = list(
        await db_session.scalars(
            select(Segment)
            .where(Segment.file_id == failed_file.id)
            .order_by(Segment.position.asc())
        )
    )
    assert len(segments) == 1
    assert segments[0].text == "Fresh transcript"


async def test_retry_rejects_non_failed_file_and_missing_resources(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
) -> None:
    project = await _create_project(db_session)
    completed_file = File(
        project_id=project.id,
        name="done.mp3",
        original_filename="done.mp3",
        mime_type="audio/mpeg",
        size_bytes=10,
        duration_seconds=5.0,
        language=FileLanguage.EN.value,
        model_name=TranscriptionModel.BASE.value,
        status=FileStatus.COMPLETED.value,
        progress_percent=100,
        storage_key="done-key",
    )
    db_session.add(completed_file)
    await db_session.commit()

    app = _build_worker_app(
        database_settings,
        db_engine,
        storage_dir=tmp_path / "media",
        runner=FakeTranscriptionRunner(),
    )

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://testserver"
    ) as client:
        conflict = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files/{completed_file.id}/retry"
        )
        assert conflict.status_code == 409
        assert "failed" in conflict.json()["detail"].lower()
        assert conflict.json()["error_code"] == "FILE_NOT_FAILED"
        assert conflict.json()["error_params"] == {"status": "completed"}

        missing_file = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files/00000000-0000-0000-0000-000000000000/retry"
        )
        assert missing_file.status_code == 404
        assert missing_file.json()["error_code"] == "FILE_NOT_FOUND"

        missing_project = await client.post(
            f"{PROJECTS_PATH}/00000000-0000-0000-0000-000000000000/files/{completed_file.id}/retry"
        )
        assert missing_project.status_code == 404
        assert missing_project.json()["error_code"] == "PROJECT_NOT_FOUND"


async def test_delete_processing_file_cancels_in_flight_job_and_removes_disk_file(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
) -> None:
    project = await _create_project(db_session, "In-Flight Delete")
    storage_dir = tmp_path / "media"
    started = threading.Event()
    cancelled = threading.Event()

    class BlockingRunner(FakeTranscriptionRunner):
        def transcribe(
            self,
            audio_path: Path,
            *,
            language: FileLanguage,
            model_name: TranscriptionModel,
            on_segment: Callable[[TranscribedSegment], None] | None = None,
            is_cancelled: Callable[[], bool] | None = None,
        ) -> list[TranscribedSegment]:
            del on_segment
            self.calls.append((audio_path, language, model_name))
            started.set()
            while is_cancelled is not None and not is_cancelled():
                threading.Event().wait(0.01)
            cancelled.set()
            raise TranscriptionCancelledError

    app = _build_worker_app(
        database_settings,
        db_engine,
        storage_dir=storage_dir,
        runner=BlockingRunner(),
    )

    async with (
        app.router.lifespan_context(app),
        AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as client,
    ):
        upload = await client.post(
            f"{PROJECTS_PATH}/{project.id}/files",
            data={"language": "en", "model_name": "base"},
            files={"file": ("live.mp3", b"audio-data", "audio/mpeg")},
        )
        assert upload.status_code == 201
        file_id = upload.json()["id"]

        assert await asyncio.to_thread(started.wait, 5.0)
        processing = await _wait_for_file_status(client, project.id, file_id, {"processing"})
        assert processing["status"] == "processing"

        delete_resp = await client.delete(f"{PROJECTS_PATH}/{project.id}/files/{file_id}")
        assert delete_resp.status_code == 204
        assert await asyncio.to_thread(cancelled.wait, 5.0)

        project_detail = await client.get(f"{PROJECTS_PATH}/{project.id}")
        assert project_detail.status_code == 200
        assert project_detail.json()["file_count"] == 0

    assert not (storage_dir / file_id).exists()
    db_session.expire_all()
    assert await db_session.get(File, UUID(file_id)) is None
    remaining_segments = list(
        await db_session.scalars(select(Segment).where(Segment.file_id == UUID(file_id)))
    )
    assert remaining_segments == []


@pytest.mark.parametrize(
    ("language", "model_name"),
    [
        (FileLanguage.JA, TranscriptionModel.BASE),
        (FileLanguage.YUE, TranscriptionModel.LARGE_V3),
    ],
)
async def test_worker_passes_newly_supported_language_codes_unchanged(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
    language: FileLanguage,
    model_name: TranscriptionModel,
) -> None:
    project = await _create_project(db_session)
    storage_dir = tmp_path / "media"
    storage_dir.mkdir(parents=True, exist_ok=True)
    storage_key = f"lang-{language.value}"
    (storage_dir / storage_key).write_bytes(b"audio-data")

    queued_file = File(
        project_id=project.id,
        name=f"sample-{language.value}.mp3",
        original_filename=f"sample-{language.value}.mp3",
        mime_type="audio/mpeg",
        size_bytes=10,
        duration_seconds=5.0,
        language=language.value,
        model_name=model_name.value,
        status=FileStatus.QUEUED.value,
        progress_percent=0,
        storage_key=storage_key,
    )
    db_session.add(queued_file)
    await db_session.commit()

    runner = FakeTranscriptionRunner(
        segments=[
            TranscribedSegment(
                position=0,
                start_seconds=0.0,
                end_seconds=5.0,
                text="Transcript text",
                words=[],
            )
        ]
    )
    app = _build_worker_app(
        database_settings,
        db_engine,
        storage_dir=storage_dir,
        runner=runner,
    )

    async with (
        app.router.lifespan_context(app),
        AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as client,
    ):
        completed = await _wait_for_file_status(
            client, project.id, str(queued_file.id), {"completed"}
        )
        assert completed["language"] == language.value
        assert completed["model_name"] == model_name.value

    assert len(runner.calls) == 1
    _audio_path, called_language, called_model = runner.calls[0]
    assert called_language == language
    assert called_model == model_name


async def test_worker_fails_file_and_continues_queue_on_exception_before_processing(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
    caplog: pytest.LogCaptureFixture,
) -> None:
    project = await _create_project(db_session)
    storage_dir = tmp_path / "media"
    storage_dir.mkdir(parents=True, exist_ok=True)
    (storage_dir / "first-key").write_bytes(b"first-audio")
    (storage_dir / "second-key").write_bytes(b"second-audio")

    first_queued_file = File(
        project_id=project.id,
        name="first-pre-processing-fail.mp3",
        original_filename="first-pre-processing-fail.mp3",
        mime_type="audio/mpeg",
        size_bytes=11,
        duration_seconds=5.0,
        language=FileLanguage.EN.value,
        model_name=TranscriptionModel.BASE.value,
        status=FileStatus.QUEUED.value,
        progress_percent=0,
        storage_key="first-key",
    )
    second_queued_file = File(
        project_id=project.id,
        name="second-good.mp3",
        original_filename="second-good.mp3",
        mime_type="audio/mpeg",
        size_bytes=12,
        duration_seconds=5.0,
        language=FileLanguage.EN.value,
        model_name=TranscriptionModel.BASE.value,
        status=FileStatus.QUEUED.value,
        progress_percent=0,
        storage_key="second-key",
    )
    db_session.add_all([first_queued_file, second_queued_file])
    await db_session.commit()

    injected_exc = RuntimeError("Transient SQLite lock at /var/db/infinitescribe.db")
    base_session_factory = async_sessionmaker(db_engine)
    failed_once = False

    @asynccontextmanager
    async def flaky_session_factory() -> AsyncIterator[AsyncSession]:
        nonlocal failed_once
        async with base_session_factory() as session:
            original_commit = session.commit

            async def flaky_commit() -> None:
                nonlocal failed_once
                if not failed_once and any(
                    isinstance(obj, File)
                    and obj.id == first_queued_file.id
                    and obj.status == FileStatus.PROCESSING.value
                    for obj in session.dirty
                ):
                    failed_once = True
                    raise injected_exc
                await original_commit()

            session.commit = flaky_commit  # type: ignore[method-assign]
            yield session

    runner = FakeTranscriptionRunner(
        segments=[
            TranscribedSegment(
                position=0,
                start_seconds=0.0,
                end_seconds=5.0,
                text="Subsequent file succeeded.",
                words=[TranscribedWord(word="Subsequent", start=0.0, end=5.0)],
            )
        ]
    )
    app = _build_worker_app(
        database_settings,
        db_engine,
        storage_dir=storage_dir,
        runner=runner,
    )
    app.state.session_factory = flaky_session_factory

    async with app.state.file_event_broker.subscribe(project.id) as event_queue:
        with capture_logger_errors("infinitescribe.services.worker", caplog):
            async with (
                app.router.lifespan_context(app),
                AsyncClient(
                    transport=ASGITransport(app=app), base_url="http://testserver"
                ) as client,
            ):
                failed = await _wait_for_file_status(
                    client,
                    project.id,
                    str(first_queued_file.id),
                    {"failed"},
                    timeout_seconds=1.5,
                )
                completed = await _wait_for_file_status(
                    client,
                    project.id,
                    str(second_queued_file.id),
                    {"completed"},
                    timeout_seconds=1.5,
                )

        published_events = _drain_published_events(event_queue)

    error_message = failed["error_message"]
    assert isinstance(error_message, str)
    assert "unexpected error" in error_message.lower()
    assert "/var/db/infinitescribe.db" not in error_message
    assert completed["progress_percent"] == 100

    failed_events = [
        event
        for event in published_events
        if event.file_id == first_queued_file.id and event.status == FileStatus.FAILED
    ]
    assert len(failed_events) == 1
    assert failed_events[0].error_message == error_message

    assert_exception_logged(caplog, injected_exc)


async def test_worker_fails_file_and_continues_queue_on_exception_during_transcription(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
    caplog: pytest.LogCaptureFixture,
) -> None:
    project = await _create_project(db_session)
    injected_exc = RuntimeError("Unexpected CTranslate2 crash at /internal/model/weights.bin")
    attempts = 0

    class FailFirstThenSucceedRunner:
        def transcribe(
            self,
            audio_path: Path,  # noqa: ARG002
            *,
            language: FileLanguage,  # noqa: ARG002
            model_name: TranscriptionModel,  # noqa: ARG002
            on_segment: Callable[[TranscribedSegment], None] | None = None,
            is_cancelled: Callable[[], bool] | None = None,  # noqa: ARG002
        ) -> list[TranscribedSegment]:
            nonlocal attempts
            attempts += 1
            if attempts == 1:
                raise injected_exc
            segment = TranscribedSegment(
                position=0,
                start_seconds=0.0,
                end_seconds=10.0,
                text="Second file transcribed.",
                words=[TranscribedWord(word="Second", start=0.0, end=10.0)],
            )
            if on_segment is not None:
                on_segment(segment)
            return [segment]

    app = _build_worker_app(
        database_settings,
        db_engine,
        storage_dir=tmp_path / "media",
        runner=FailFirstThenSucceedRunner(),  # type: ignore[arg-type]
    )

    async with app.state.file_event_broker.subscribe(project.id) as event_queue:
        with capture_logger_errors("infinitescribe.services.worker", caplog):
            async with (
                app.router.lifespan_context(app),
                AsyncClient(
                    transport=ASGITransport(app=app), base_url="http://testserver"
                ) as client,
            ):
                first = await client.post(
                    f"{PROJECTS_PATH}/{project.id}/files",
                    data={"language": "en", "model_name": "base"},
                    files={"file": ("first-fail.mp3", b"audio-1", "audio/mpeg")},
                )
                second = await client.post(
                    f"{PROJECTS_PATH}/{project.id}/files",
                    data={"language": "en", "model_name": "base"},
                    files={"file": ("second-ok.mp3", b"audio-2", "audio/mpeg")},
                )
                assert first.status_code == 201
                assert second.status_code == 201
                first_id = first.json()["id"]
                second_id = second.json()["id"]

                failed = await _wait_for_file_status(client, project.id, first_id, {"failed"})
                completed = await _wait_for_file_status(
                    client, project.id, second_id, {"completed"}
                )

        published_events = _drain_published_events(event_queue)

    error_message = failed["error_message"]
    assert isinstance(error_message, str)
    assert "unexpected error" in error_message.lower()
    assert "/internal/model/weights.bin" not in error_message
    assert completed["progress_percent"] == 100

    failed_events = [
        event
        for event in published_events
        if event.file_id == UUID(first_id) and event.status == FileStatus.FAILED
    ]
    assert len(failed_events) == 1
    assert failed_events[0].error_message == error_message

    assert_exception_logged(caplog, injected_exc)


async def test_worker_fails_file_and_continues_queue_on_exception_during_completion_persistence(
    database_settings: Settings,
    db_engine: AsyncEngine,
    db_session: AsyncSession,
    tmp_path: Path,
    caplog: pytest.LogCaptureFixture,
) -> None:
    project = await _create_project(db_session)
    attempts = 0

    class DuplicatePositionThenValidRunner:
        def transcribe(
            self,
            audio_path: Path,  # noqa: ARG002
            *,
            language: FileLanguage,  # noqa: ARG002
            model_name: TranscriptionModel,  # noqa: ARG002
            on_segment: Callable[[TranscribedSegment], None] | None = None,
            is_cancelled: Callable[[], bool] | None = None,  # noqa: ARG002
        ) -> list[TranscribedSegment]:
            nonlocal attempts
            attempts += 1
            if attempts == 1:
                # Duplicate position triggers IntegrityError while persisting completion.
                return [
                    TranscribedSegment(
                        position=0,
                        start_seconds=0.0,
                        end_seconds=4.0,
                        text="First duplicate",
                        words=[],
                    ),
                    TranscribedSegment(
                        position=0,
                        start_seconds=4.0,
                        end_seconds=8.0,
                        text="Second duplicate",
                        words=[],
                    ),
                ]
            segment = TranscribedSegment(
                position=0,
                start_seconds=0.0,
                end_seconds=10.0,
                text="Persisted cleanly.",
                words=[TranscribedWord(word="Persisted", start=0.0, end=10.0)],
            )
            if on_segment is not None:
                on_segment(segment)
            return [segment]

    app = _build_worker_app(
        database_settings,
        db_engine,
        storage_dir=tmp_path / "media",
        runner=DuplicatePositionThenValidRunner(),  # type: ignore[arg-type]
    )

    async with app.state.file_event_broker.subscribe(project.id) as event_queue:
        with capture_logger_errors("infinitescribe.services.worker", caplog):
            async with (
                app.router.lifespan_context(app),
                AsyncClient(
                    transport=ASGITransport(app=app), base_url="http://testserver"
                ) as client,
            ):
                first = await client.post(
                    f"{PROJECTS_PATH}/{project.id}/files",
                    data={"language": "en", "model_name": "base"},
                    files={"file": ("persist-fail.mp3", b"audio-1", "audio/mpeg")},
                )
                second = await client.post(
                    f"{PROJECTS_PATH}/{project.id}/files",
                    data={"language": "en", "model_name": "base"},
                    files={"file": ("persist-ok.mp3", b"audio-2", "audio/mpeg")},
                )
                assert first.status_code == 201
                assert second.status_code == 201
                first_id = first.json()["id"]
                second_id = second.json()["id"]

                failed = await _wait_for_file_status(client, project.id, first_id, {"failed"})
                completed = await _wait_for_file_status(
                    client, project.id, second_id, {"completed"}
                )

        published_events = _drain_published_events(event_queue)

    error_message = failed["error_message"]
    assert isinstance(error_message, str)
    assert "unexpected error" in error_message.lower()
    assert "uq_segments_file_id_position" not in error_message
    assert "UNIQUE constraint" not in error_message
    assert completed["progress_percent"] == 100

    failed_events = [
        event
        for event in published_events
        if event.file_id == UUID(first_id) and event.status == FileStatus.FAILED
    ]
    assert len(failed_events) == 1
    assert failed_events[0].error_message == error_message

    first_segments = list(
        await db_session.scalars(select(Segment).where(Segment.file_id == UUID(first_id)))
    )
    assert first_segments == []

    error_records = [
        record
        for record in caplog.records
        if record.levelno >= logging.ERROR and record.exc_info is not None
    ]
    assert len(error_records) == 1
    assert error_records[0].exc_info is not None
    assert isinstance(error_records[0].exc_info[1], IntegrityError)
    assert error_records[0].exc_info[2] is not None
