from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy.ext.asyncio import async_sessionmaker

from infinitescribe.core.config import Settings, get_settings
from infinitescribe.core.errors import register_exception_handlers
from infinitescribe.db.session import (
    create_database_engine,
    ensure_sqlite_parent_dir,
    run_startup_migrations,
)
from infinitescribe.routers.health import router as health_router
from infinitescribe.routers.v1 import create_v1_router
from infinitescribe.services.file_events import FileEventBroker
from infinitescribe.services.model_manager import (
    HuggingFaceModelDownloader,
    ModelDownloader,
    ModelDownloadManager,
)
from infinitescribe.services.transcription import (
    FasterWhisperTranscriptionRunner,
    TranscriptionRunner,
)
from infinitescribe.services.worker import TranscriptionWorker

BUNDLED_STATIC_DIR = Path(__file__).resolve().parent / "static"


def _resolve_static_dir(settings: Settings) -> Path | None:
    candidate = settings.static_dir if settings.static_dir is not None else BUNDLED_STATIC_DIR
    resolved = candidate.resolve()
    if resolved.is_dir() and (resolved / "index.html").is_file():
        return resolved
    return None


def _is_reserved_path(full_path: str, api_v1_prefix: str) -> bool:
    normalized = full_path.strip("/")
    prefixes = ("api", "health", api_v1_prefix.strip("/"))
    return any(
        bool(prefix) and (normalized == prefix or normalized.startswith(f"{prefix}/"))
        for prefix in prefixes
    )


def _mount_spa(application: FastAPI, static_dir: Path, api_v1_prefix: str) -> None:
    assets_dir = static_dir / "assets"
    if assets_dir.is_dir():
        application.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    index_file = static_dir / "index.html"

    @application.get("/{full_path:path}", include_in_schema=False)
    async def serve_spa(full_path: str) -> FileResponse:
        if _is_reserved_path(full_path, api_v1_prefix):
            raise HTTPException(status_code=404, detail="Not Found")

        if full_path:
            candidate = (static_dir / full_path).resolve()
            if candidate.is_relative_to(static_dir) and candidate.is_file():
                return FileResponse(candidate)

        return FileResponse(index_file)


def close_sse_streams(application: FastAPI) -> None:
    """Signal active File and Transcription Model SSE subscribers to close."""
    broker = getattr(application.state, "file_event_broker", None)
    if broker is not None:
        broker.close()
    download_manager = getattr(application.state, "model_download_manager", None)
    if download_manager is not None:
        download_manager.close_subscribers()


def create_app(
    settings: Settings | None = None,
    *,
    transcription_runner: TranscriptionRunner | None = None,
    model_downloader: ModelDownloader | None = None,
) -> FastAPI:
    """Build the FastAPI application from the supplied or environment settings."""
    resolved_settings = settings or get_settings()
    engine = create_database_engine(resolved_settings)
    resolved_runner = transcription_runner or FasterWhisperTranscriptionRunner(
        cache_dir=resolved_settings.whisper_cache_dir
    )
    resolved_downloader = model_downloader or HuggingFaceModelDownloader(
        cache_dir=resolved_settings.whisper_cache_dir
    )

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        resolved_settings.storage_dir.mkdir(parents=True, exist_ok=True)
        ensure_sqlite_parent_dir(resolved_settings.resolved_database_url)
        if resolved_settings.auto_migrate:
            await run_startup_migrations(engine)
        worker = TranscriptionWorker(
            session_factory=app.state.session_factory,
            storage_dir=resolved_settings.storage_dir,
            runner=app.state.transcription_runner,
            event_broker=app.state.file_event_broker,
        )
        app.state.transcription_worker = worker
        await worker.start()
        try:
            yield
        finally:
            app.state.file_event_broker.close()
            await app.state.model_download_manager.close()
            await worker.stop()
            await engine.dispose()

    application = FastAPI(title=resolved_settings.app_name, lifespan=lifespan)
    application.state.settings = resolved_settings
    application.state.session_factory = async_sessionmaker(engine)
    application.state.transcription_runner = resolved_runner
    application.state.transcription_worker = None
    application.state.file_event_broker = FileEventBroker()
    application.state.model_downloader = resolved_downloader
    application.state.model_download_manager = ModelDownloadManager(downloader=resolved_downloader)

    application.add_middleware(
        CORSMiddleware,
        allow_origins=resolved_settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    register_exception_handlers(application)

    application.include_router(health_router)
    application.include_router(create_v1_router(resolved_settings.api_v1_prefix))

    static_dir = _resolve_static_dir(resolved_settings)
    if static_dir is not None:
        _mount_spa(application, static_dir, resolved_settings.api_v1_prefix)

    return application


app = create_app()
