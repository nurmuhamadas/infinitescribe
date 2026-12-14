from contextlib import aclosing

from sqlalchemy.ext.asyncio import AsyncSession
from starlette.requests import Request

from app.core.config import Settings
from app.db.base import Base
from app.db.session import create_engine
from app.dependencies import get_db_session
from app.main import create_app


def test_database_url_is_built_from_configured_settings() -> None:
    settings = Settings(
        db_host="db.internal",
        db_port=6543,
        db_name="scribe",
        db_user="alice",
        db_password="s3cret",  # noqa: S106 - not a real credential
    )

    url = settings.database_url.render_as_string(hide_password=False)

    assert url == "postgresql+asyncpg://alice:s3cret@db.internal:6543/scribe"


async def test_engine_targets_the_configured_database(settings: Settings) -> None:
    engine = create_engine(settings)

    try:
        assert engine.url.drivername == "postgresql+asyncpg"
        assert engine.url.database == settings.db_name
    finally:
        await engine.dispose()


def test_declarative_base_has_no_models_yet() -> None:
    assert Base.metadata.tables == {}


async def test_session_dependency_yields_an_async_session(settings: Settings) -> None:
    app = create_app(settings)
    async with aclosing(get_db_session(Request({"type": "http", "app": app}))) as sessions:
        session = await anext(sessions)

    assert isinstance(session, AsyncSession)
