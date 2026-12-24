from contextlib import aclosing
from pathlib import Path

from sqlalchemy.ext.asyncio import AsyncSession
from starlette.requests import Request

from app.core.config import Settings
from app.db.session import create_database_engine
from app.dependencies import get_db_session
from app.main import create_app


def read_example_environment() -> dict[str, str]:
    """Parse the committed example environment file into key/value pairs."""
    example = Path(__file__).resolve().parents[1] / ".env.example"
    entries: dict[str, str] = {}
    for line in example.read_text(encoding="utf-8").splitlines():
        if not line or line.startswith("#"):
            continue
        key, separator, value = line.partition("=")
        if separator:
            entries[key] = value
    return entries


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


async def test_engine_targets_the_configured_database(app_settings: Settings) -> None:
    engine = create_database_engine(app_settings)

    try:
        assert engine.url.drivername == "postgresql+asyncpg"
        assert engine.url.database == app_settings.db_name
    finally:
        await engine.dispose()


async def test_session_dependency_yields_an_async_session(app_settings: Settings) -> None:
    app = create_app(app_settings)
    async with aclosing(get_db_session(Request({"type": "http", "app": app}))) as sessions:
        session = await anext(sessions)

    assert isinstance(session, AsyncSession)


def test_example_environment_matches_database_defaults() -> None:
    settings = Settings(_env_file=None)
    example = read_example_environment()

    assert example["INFINITESCRIBE_DB_HOST"] == settings.db_host
    assert example["INFINITESCRIBE_DB_PORT"] == str(settings.db_port)
    assert example["INFINITESCRIBE_DB_NAME"] == settings.db_name
    assert example["INFINITESCRIBE_DB_USER"] == settings.db_user
    assert example["INFINITESCRIBE_DB_PASSWORD"] == settings.db_password
