from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import Settings, get_settings
from app.db.session import create_engine, create_session_factory
from app.routers.health import router as health_router
from app.routers.v1 import create_v1_router


def create_app(settings: Settings | None = None) -> FastAPI:
    """Build the FastAPI application from the supplied or environment settings."""
    resolved_settings = settings or get_settings()
    engine = create_engine(resolved_settings)

    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncIterator[None]:
        yield
        await engine.dispose()

    application = FastAPI(title=resolved_settings.app_name, lifespan=lifespan)
    application.state.engine = engine
    application.state.session_factory = create_session_factory(engine)

    application.add_middleware(
        CORSMiddleware,
        allow_origins=resolved_settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    application.include_router(health_router)
    application.include_router(create_v1_router(resolved_settings.api_v1_prefix))

    return application


app = create_app()
