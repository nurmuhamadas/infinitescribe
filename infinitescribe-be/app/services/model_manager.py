import asyncio
import contextlib
import logging
import shutil
import threading
from collections.abc import AsyncIterator, Callable
from contextlib import asynccontextmanager, suppress
from pathlib import Path
from typing import Protocol

from app.schemas.system import (
    MODEL_ESTIMATED_SIZES_BYTES,
    ModelDownloadEvent,
    ModelDownloadStatus,
    TranscriptionModel,
)
from app.services.media import _resolve_hf_cache_dir

logger = logging.getLogger(__name__)

_MAX_SUBSCRIBER_QUEUE_SIZE = 128

ProgressCallback = Callable[[int, int | None], None]


class ModelDownloadCancelledError(Exception):
    """Raised when an active Transcription Model download is cancelled."""


class ModelDownloadConflictError(RuntimeError):
    """Raised when an operation conflicts with an active model download."""


class ModelInUseError(RuntimeError):
    """Raised when deleting a model currently used by an in-flight transcription."""


class NoActiveDownloadError(LookupError):
    """Raised when attempting to cancel with no active model download."""


class ModelDownloader(Protocol):
    """Boundary seam for downloading and deleting cached Transcription Models."""

    def download(
        self,
        model: TranscriptionModel,
        *,
        on_progress: ProgressCallback | None = None,
        is_cancelled: Callable[[], bool] | None = None,
    ) -> None:
        """Download ``model`` into the cache directory synchronously."""
        ...

    def delete(self, model: TranscriptionModel) -> None:
        """Delete cached files for ``model`` synchronously."""
        ...


def _model_repo_id(model: TranscriptionModel) -> str:
    return f"Systran/faster-whisper-{model.value}"


def _compute_progress_percent(downloaded_bytes: int, total_bytes: int | None) -> int:
    if total_bytes is None or total_bytes <= 0:
        return 0
    return max(0, min(100, int((downloaded_bytes / total_bytes) * 100)))


class _ByteProgressTracker:
    """Aggregates concurrent per-file tqdm byte progress bars safely."""

    def __init__(
        self,
        *,
        on_progress: ProgressCallback | None,
        is_cancelled: Callable[[], bool] | None,
    ) -> None:
        self._on_progress = on_progress
        self._is_cancelled = is_cancelled
        self._lock = threading.Lock()
        self._bars: dict[int, tuple[int, int]] = {}

    def check_cancelled(self) -> None:
        if self._is_cancelled is not None and self._is_cancelled():
            raise ModelDownloadCancelledError

    def update_bar(self, bar_id: int, downloaded: int, total: int | None) -> None:
        self.check_cancelled()
        with self._lock:
            prev_downloaded, prev_total = self._bars.get(bar_id, (0, 0))
            next_downloaded = max(prev_downloaded, downloaded)
            next_total = total if total is not None and total > 0 else prev_total
            self._bars[bar_id] = (next_downloaded, next_total)
            total_downloaded = sum(item[0] for item in self._bars.values())
            total_expected = sum(item[1] for item in self._bars.values())

        if self._on_progress is not None:
            self._on_progress(total_downloaded, total_expected if total_expected > 0 else None)


class HuggingFaceModelDownloader:
    """ModelDownloader backed by ``huggingface_hub.snapshot_download``."""

    def __init__(self, cache_dir: Path | None = None) -> None:
        self._cache_dir = _resolve_hf_cache_dir(cache_dir)

    @property
    def cache_dir(self) -> Path:
        return self._cache_dir

    def download(
        self,
        model: TranscriptionModel,
        *,
        on_progress: ProgressCallback | None = None,
        is_cancelled: Callable[[], bool] | None = None,
    ) -> None:
        from huggingface_hub import snapshot_download
        from huggingface_hub.utils import tqdm as hf_tqdm  # type: ignore[attr-defined]

        tracker = _ByteProgressTracker(on_progress=on_progress, is_cancelled=is_cancelled)
        tracker.check_cancelled()

        class _TrackedTqdm(hf_tqdm):
            def __init__(self, *args: object, **kwargs: object) -> None:
                tracker.check_cancelled()
                super().__init__(*args, **kwargs)  # type: ignore[no-untyped-call]
                self._is_byte_bar = kwargs.get("unit") == "B" or getattr(self, "unit", None) == "B"
                if self._is_byte_bar:
                    total = int(self.total) if self.total is not None else None
                    tracker.update_bar(id(self), int(self.n or 0), total)

            def update(self, n: float | None = 1) -> bool | None:
                tracker.check_cancelled()
                result: bool | None = super().update(n)
                if getattr(self, "_is_byte_bar", False):
                    total = int(self.total) if self.total is not None else None
                    tracker.update_bar(id(self), int(self.n or 0), total)
                return result

        self._cache_dir.mkdir(parents=True, exist_ok=True)
        snapshot_download(
            repo_id=_model_repo_id(model),
            cache_dir=str(self._cache_dir),
            tqdm_class=_TrackedTqdm,
        )

    def delete(self, model: TranscriptionModel) -> None:
        candidates = (
            self._cache_dir / f"models--Systran--faster-whisper-{model.value}",
            self._cache_dir / model.value,
            self._cache_dir / f"faster-whisper-{model.value}",
        )
        for candidate in candidates:
            if candidate.is_dir():
                shutil.rmtree(candidate)


def _enqueue_latest(
    queue: asyncio.Queue[ModelDownloadEvent | None],
    item: ModelDownloadEvent | None,
) -> None:
    if queue.full():
        with suppress(asyncio.QueueEmpty):
            queue.get_nowait()
    with suppress(asyncio.QueueFull):
        queue.put_nowait(item)


class ModelDownloadManager:
    """Coordinates a single in-memory active model download and SSE event subscribers."""

    def __init__(
        self,
        *,
        downloader: ModelDownloader,
        max_queue_size: int = _MAX_SUBSCRIBER_QUEUE_SIZE,
    ) -> None:
        self._downloader = downloader
        self._max_queue_size = max_queue_size
        self._active_model: TranscriptionModel | None = None
        self._active_event: ModelDownloadEvent | None = None
        self._cancel_event: threading.Event | None = None
        self._task: asyncio.Task[None] | None = None
        self._last_states: dict[TranscriptionModel, ModelDownloadEvent] = {}
        self._subscribers: set[asyncio.Queue[ModelDownloadEvent | None]] = set()
        self._closed = False

    @property
    def active_model(self) -> TranscriptionModel | None:
        return self._active_model

    @property
    def active_event(self) -> ModelDownloadEvent | None:
        return self._active_event

    def is_downloading(self, model: TranscriptionModel | None = None) -> bool:
        if self._active_model is None:
            return False
        if model is None:
            return True
        return self._active_model == model

    def get_model_state(self, model: TranscriptionModel) -> ModelDownloadEvent | None:
        if self._active_model == model and self._active_event is not None:
            return self._active_event
        return self._last_states.get(model)

    def _broadcast(self, event: ModelDownloadEvent) -> None:
        self._last_states[event.model] = event
        if self._active_model == event.model:
            self._active_event = event
        if self._closed:
            return
        for queue in list(self._subscribers):
            _enqueue_latest(queue, event)

    def start_download(self, model: TranscriptionModel) -> ModelDownloadEvent:
        """Start downloading ``model`` in the background if no download is active."""
        if self._active_model is not None:
            msg = f"Model download already in progress for '{self._active_model.value}'"
            raise ModelDownloadConflictError(msg)

        estimated_size = MODEL_ESTIMATED_SIZES_BYTES[model]
        cancel_event = threading.Event()
        initial_event = ModelDownloadEvent(
            model=model,
            status=ModelDownloadStatus.DOWNLOADING,
            downloaded_bytes=0,
            total_bytes=estimated_size,
            progress_percent=0,
            error_message=None,
        )
        self._active_model = model
        self._active_event = initial_event
        self._cancel_event = cancel_event
        self._broadcast(initial_event)

        loop = asyncio.get_running_loop()
        self._task = asyncio.create_task(
            self._run_download(model, cancel_event, loop),
            name=f"model-download-{model.value}",
        )
        return initial_event

    async def _run_download(
        self,
        model: TranscriptionModel,
        cancel_event: threading.Event,
        loop: asyncio.AbstractEventLoop,
    ) -> None:
        estimated_size = MODEL_ESTIMATED_SIZES_BYTES[model]
        last_downloaded = 0
        last_percent = -1

        def on_progress(downloaded_bytes: int, total_bytes: int | None) -> None:
            nonlocal last_downloaded, last_percent
            if cancel_event.is_set() or self._closed:
                return
            resolved_total = total_bytes if total_bytes is not None and total_bytes > 0 else (
                estimated_size
            )
            percent = _compute_progress_percent(downloaded_bytes, resolved_total)
            if percent == last_percent and downloaded_bytes <= last_downloaded:
                return
            last_downloaded = downloaded_bytes
            last_percent = percent
            event = ModelDownloadEvent(
                model=model,
                status=ModelDownloadStatus.DOWNLOADING,
                downloaded_bytes=downloaded_bytes,
                total_bytes=resolved_total,
                progress_percent=percent,
                error_message=None,
            )
            with suppress(RuntimeError):
                loop.call_soon_threadsafe(self._emit_progress_if_active, event)

        try:
            await asyncio.to_thread(
                self._downloader.download,
                model,
                on_progress=on_progress,
                is_cancelled=cancel_event.is_set,
            )
            if cancel_event.is_set():
                final_event = ModelDownloadEvent(
                    model=model,
                    status=ModelDownloadStatus.CANCELLED,
                    downloaded_bytes=last_downloaded,
                    total_bytes=estimated_size,
                    progress_percent=_compute_progress_percent(last_downloaded, estimated_size),
                    error_message=None,
                )
            else:
                final_total = max(last_downloaded, estimated_size)
                final_event = ModelDownloadEvent(
                    model=model,
                    status=ModelDownloadStatus.COMPLETED,
                    downloaded_bytes=final_total,
                    total_bytes=final_total,
                    progress_percent=100,
                    error_message=None,
                )
        except ModelDownloadCancelledError:
            final_event = ModelDownloadEvent(
                model=model,
                status=ModelDownloadStatus.CANCELLED,
                downloaded_bytes=last_downloaded,
                total_bytes=estimated_size,
                progress_percent=_compute_progress_percent(last_downloaded, estimated_size),
                error_message=None,
            )
        except asyncio.CancelledError:
            cancel_event.set()
            final_event = ModelDownloadEvent(
                model=model,
                status=ModelDownloadStatus.CANCELLED,
                downloaded_bytes=last_downloaded,
                total_bytes=estimated_size,
                progress_percent=_compute_progress_percent(last_downloaded, estimated_size),
                error_message=None,
            )
            self._finish_download(final_event)
            raise
        except Exception as exc:
            if cancel_event.is_set():
                final_event = ModelDownloadEvent(
                    model=model,
                    status=ModelDownloadStatus.CANCELLED,
                    downloaded_bytes=last_downloaded,
                    total_bytes=estimated_size,
                    progress_percent=_compute_progress_percent(last_downloaded, estimated_size),
                    error_message=None,
                )
            else:
                logger.exception("Failed to download model %s", model.value)
                message = str(exc).strip() or exc.__class__.__name__
                final_event = ModelDownloadEvent(
                    model=model,
                    status=ModelDownloadStatus.FAILED,
                    downloaded_bytes=last_downloaded,
                    total_bytes=estimated_size,
                    progress_percent=_compute_progress_percent(last_downloaded, estimated_size),
                    error_message=message,
                )

        self._finish_download(final_event)

    def _emit_progress_if_active(self, event: ModelDownloadEvent) -> None:
        if self._active_model != event.model:
            return
        if self._cancel_event is not None and self._cancel_event.is_set():
            return
        self._broadcast(event)

    def _finish_download(self, event: ModelDownloadEvent) -> None:
        self._active_model = None
        self._active_event = None
        self._cancel_event = None
        self._task = None
        self._broadcast(event)

    def cancel_active(self) -> ModelDownloadEvent:
        """Signal cancellation for the currently active model download."""
        if self._active_model is None or self._cancel_event is None or self._active_event is None:
            msg = "No active model download to cancel"
            raise NoActiveDownloadError(msg)

        self._cancel_event.set()
        return self._active_event.model_copy(update={"status": ModelDownloadStatus.CANCELLED})

    async def delete_model(
        self,
        model: TranscriptionModel,
        *,
        active_transcription_model: TranscriptionModel | None = None,
    ) -> None:
        """Delete a cached Transcription Model unless it is downloading or in use."""
        if self.is_downloading(model):
            msg = f"Cannot delete model '{model.value}' while it is downloading"
            raise ModelDownloadConflictError(msg)
        if active_transcription_model == model:
            msg = (
                f"Cannot delete model '{model.value}' while it is in use by an active transcription"
            )
            raise ModelInUseError(msg)

        await asyncio.to_thread(self._downloader.delete, model)
        self._last_states.pop(model, None)

    @asynccontextmanager
    async def subscribe(self) -> AsyncIterator[asyncio.Queue[ModelDownloadEvent | None]]:
        """Register an SSE subscriber queue and clean it up on disconnect."""
        queue: asyncio.Queue[ModelDownloadEvent | None] = asyncio.Queue(
            maxsize=self._max_queue_size
        )
        if self._closed:
            queue.put_nowait(None)
            yield queue
            return

        self._subscribers.add(queue)
        try:
            yield queue
        finally:
            self._subscribers.discard(queue)

    async def close(self) -> None:
        """Cancel any active download, wait briefly for exit, and close SSE subscribers."""
        self._closed = True
        if self._cancel_event is not None:
            self._cancel_event.set()
        task = self._task
        if task is not None:
            with contextlib.suppress(asyncio.CancelledError):
                await task
        for queue in list(self._subscribers):
            _enqueue_latest(queue, None)
