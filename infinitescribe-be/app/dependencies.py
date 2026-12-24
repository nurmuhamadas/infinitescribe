from collections.abc import AsyncGenerator, Callable

from fastapi import Request
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.core.config import Settings
from app.services.media import (
    ComputeDeviceProbe,
    CTranslate2ComputeDeviceProbe,
    LocalModelCacheInspector,
    MediaProbe,
    ModelCacheInspector,
    PyAvMediaProbe,
)
from app.services.model_manager import (
    HuggingFaceModelDownloader,
    ModelDownloader,
    ModelDownloadManager,
)
from app.services.worker import TranscriptionWorker


def get_app_settings(request: Request) -> Settings:
    """Return the Settings bound to the active FastAPI application."""
    settings: Settings = request.app.state.settings
    return settings


def get_media_probe() -> MediaProbe:
    """Return the default PyAV-backed MediaProbe."""
    return PyAvMediaProbe()


def get_model_cache_inspector(request: Request) -> ModelCacheInspector:
    """Return the local cache inspector configured for the active application."""
    settings = get_app_settings(request)
    return LocalModelCacheInspector(cache_dir=settings.whisper_cache_dir)


def get_model_downloader(request: Request) -> ModelDownloader:
    """Return the ModelDownloader bound to app state, or the default Hugging Face downloader."""
    downloader: ModelDownloader | None = getattr(request.app.state, "model_downloader", None)
    if downloader is not None:
        return downloader
    settings = get_app_settings(request)
    return HuggingFaceModelDownloader(cache_dir=settings.whisper_cache_dir)


def get_model_download_manager(request: Request) -> ModelDownloadManager:
    """Return the ModelDownloadManager bound to the active FastAPI application."""
    manager: ModelDownloadManager = request.app.state.model_download_manager
    return manager


def get_compute_device_probe(request: Request) -> ComputeDeviceProbe:
    """Return the compute device probe wired to the active TranscriptionRunner."""
    runner = getattr(request.app.state, "transcription_runner", None)
    return CTranslate2ComputeDeviceProbe(
        cuda_oom_fallback=lambda: bool(getattr(runner, "cuda_oom_fallback_occurred", False))
    )


def get_transcription_worker(request: Request) -> TranscriptionWorker | None:
    """Return the active TranscriptionWorker bound to app state, if running."""
    worker: TranscriptionWorker | None = getattr(request.app.state, "transcription_worker", None)
    return worker


def register_post_commit(session: AsyncSession, callback: Callable[[], None]) -> None:
    """Register a synchronous callback to run immediately after the session commits."""
    callbacks: list[Callable[[], None]] = session.info.setdefault("post_commit", [])
    callbacks.append(callback)


async def get_db_session(request: Request) -> AsyncGenerator[AsyncSession, None]:
    """Yield the request-scoped database session.

    The session commits when the request succeeds and rolls back when it raises,
    so handlers own their statements but not the transaction boundary. No
    connection opens until a statement runs, so handlers that do not touch the
    database work while it is unavailable.
    """
    session_factory: async_sessionmaker[AsyncSession] = request.app.state.session_factory
    async with session_factory() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise
        await session.commit()
        post_commit: list[Callable[[], None]] = session.info.get("post_commit", [])
        for callback in post_commit:
            callback()
