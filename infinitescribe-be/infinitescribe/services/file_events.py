import asyncio
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager, suppress
from uuid import UUID

from infinitescribe.models.file import File
from infinitescribe.schemas.file import FileStatus, FileStatusEvent

_MAX_SUBSCRIBER_QUEUE_SIZE = 256


def build_file_status_event(file_record: File) -> FileStatusEvent:
    """Build a FileStatusEvent snapshot from a persisted File ORM model."""
    return FileStatusEvent(
        file_id=file_record.id,
        project_id=file_record.project_id,
        folder_id=file_record.folder_id,
        status=FileStatus(file_record.status),
        progress_percent=file_record.progress_percent,
        error_message=file_record.error_message,
        error_code=file_record.error_code,
        error_params=file_record.error_params,
    )


def _enqueue_latest(
    queue: asyncio.Queue[FileStatusEvent | None],
    item: FileStatusEvent | None,
) -> None:
    if queue.full():
        with suppress(asyncio.QueueEmpty):
            queue.get_nowait()
    with suppress(asyncio.QueueFull):
        queue.put_nowait(item)


class FileEventBroker:
    """In-process pub/sub broker for per-Project File status SSE streams."""

    def __init__(self, *, max_queue_size: int = _MAX_SUBSCRIBER_QUEUE_SIZE) -> None:
        self._max_queue_size = max_queue_size
        self._subscribers: dict[UUID, set[asyncio.Queue[FileStatusEvent | None]]] = {}
        self._closed = False

    def publish(self, event: FileStatusEvent) -> None:
        """Broadcast a File status event to all active subscribers for its Project."""
        if self._closed:
            return
        queues = self._subscribers.get(event.project_id)
        if not queues:
            return
        for queue in list(queues):
            _enqueue_latest(queue, event)

    @asynccontextmanager
    async def subscribe(
        self,
        project_id: UUID,
    ) -> AsyncIterator[asyncio.Queue[FileStatusEvent | None]]:
        """Register a subscriber queue for a Project and clean it up on exit."""
        queue: asyncio.Queue[FileStatusEvent | None] = asyncio.Queue(maxsize=self._max_queue_size)
        if self._closed:
            queue.put_nowait(None)
            yield queue
            return

        project_subscribers = self._subscribers.setdefault(project_id, set())
        project_subscribers.add(queue)
        try:
            yield queue
        finally:
            project_subscribers.discard(queue)
            if not project_subscribers:
                self._subscribers.pop(project_id, None)

    def close(self) -> None:
        """Signal all active subscribers to terminate cleanly."""
        self._closed = True
        for queues in list(self._subscribers.values()):
            for queue in list(queues):
                _enqueue_latest(queue, None)
