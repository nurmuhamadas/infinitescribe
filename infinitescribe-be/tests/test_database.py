from contextlib import aclosing
from pathlib import Path

import pytest
from platformdirs import user_data_path
from sqlalchemy import text
from sqlalchemy.exc import OperationalError
from sqlalchemy.ext.asyncio import AsyncSession
from starlette.requests import Request

from infinitescribe.core.config import DEFAULT_SQLITE_FILENAME, Settings
from infinitescribe.db.session import (
    SQLITE_BUSY_TIMEOUT_MS,
    create_database_engine,
    ensure_sqlite_parent_dir,
)
from infinitescribe.dependencies import get_db_session
from infinitescribe.main import create_app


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


def test_default_paths_use_platformdirs_data_directory() -> None:
    settings = Settings(_env_file=None)
    expected_data_dir = user_data_path("InfiniteScribe", appauthor=False)

    assert settings.data_dir == expected_data_dir
    assert settings.storage_dir == expected_data_dir / "storage"
    assert settings.resolved_database_url.drivername == "sqlite+aiosqlite"
    assert settings.resolved_database_url.database == str(
        expected_data_dir / DEFAULT_SQLITE_FILENAME
    )
    assert settings.auto_migrate is True


def test_data_dir_and_storage_dir_and_database_url_overrides(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    custom_data_dir = tmp_path / "custom-data"
    monkeypatch.setenv("INFINITESCRIBE_DATA_DIR", str(custom_data_dir))
    monkeypatch.delenv("INFINITESCRIBE_STORAGE_DIR", raising=False)
    monkeypatch.delenv("INFINITESCRIBE_DATABASE_URL", raising=False)

    derived = Settings(_env_file=None)
    assert derived.data_dir == custom_data_dir
    assert derived.storage_dir == custom_data_dir / "storage"
    assert derived.resolved_database_url.database == str(custom_data_dir / DEFAULT_SQLITE_FILENAME)

    custom_storage = tmp_path / "other-storage"
    custom_db = tmp_path / "other" / "custom.db"
    monkeypatch.setenv("INFINITESCRIBE_STORAGE_DIR", str(custom_storage))
    monkeypatch.setenv("INFINITESCRIBE_DATABASE_URL", f"sqlite+aiosqlite:///{custom_db}")

    overridden = Settings(_env_file=None)
    assert overridden.storage_dir == custom_storage
    assert overridden.resolved_database_url.render_as_string(hide_password=False) == (
        f"sqlite+aiosqlite:///{custom_db}"
    )


async def test_engine_configures_sqlite_wal_foreign_keys_and_busy_timeout(
    tmp_path: Path,
) -> None:
    settings = Settings(_env_file=None, data_dir=tmp_path / "db-data")
    ensure_sqlite_parent_dir(settings.resolved_database_url)
    engine = create_database_engine(settings)

    try:
        assert engine.url.drivername == "sqlite+aiosqlite"
        assert engine.url.database == str(settings.data_dir / DEFAULT_SQLITE_FILENAME)
        async with engine.connect() as connection:
            journal_mode = await connection.scalar(text("PRAGMA journal_mode"))
            foreign_keys = await connection.scalar(text("PRAGMA foreign_keys"))
            busy_timeout = await connection.scalar(text("PRAGMA busy_timeout"))
        assert str(journal_mode).lower() == "wal"
        assert foreign_keys == 1
        assert busy_timeout == SQLITE_BUSY_TIMEOUT_MS
    finally:
        await engine.dispose()


async def test_lifespan_creates_directories_and_auto_migrates_when_enabled(
    tmp_path: Path,
) -> None:
    data_dir = tmp_path / "nested" / "empty-data"
    settings = Settings(_env_file=None, data_dir=data_dir, auto_migrate=True)
    app = create_app(settings)

    async with app.router.lifespan_context(app):
        assert data_dir.is_dir()
        assert settings.storage_dir.is_dir()
        assert (data_dir / DEFAULT_SQLITE_FILENAME).is_file()
        async with app.state.session_factory() as session:
            revision = await session.scalar(text("SELECT version_num FROM alembic_version"))
            tables = set(
                await session.scalars(text("SELECT name FROM sqlite_master WHERE type='table'"))
            )
            file_columns = {
                row[1] for row in (await session.execute(text("PRAGMA table_info(files)"))).all()
            }

    assert revision == "0002_add_file_error_code"
    assert {"projects", "folders", "files", "segments"}.issubset(tables)
    assert {"error_code", "error_params"}.issubset(file_columns)


def test_dotenv_file_overrides_data_storage_and_database_url(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    for key in (
        "INFINITESCRIBE_DATA_DIR",
        "INFINITESCRIBE_STORAGE_DIR",
        "INFINITESCRIBE_DATABASE_URL",
        "INFINITESCRIBE_AUTO_MIGRATE",
    ):
        monkeypatch.delenv(key, raising=False)

    env_file = tmp_path / ".env"
    data_dir = tmp_path / "env-data"
    storage_dir = tmp_path / "env-storage"
    db_path = tmp_path / "env.db"
    env_file.write_text(
        f"INFINITESCRIBE_DATA_DIR={data_dir}\n"
        f"INFINITESCRIBE_STORAGE_DIR={storage_dir}\n"
        f"INFINITESCRIBE_DATABASE_URL=sqlite+aiosqlite:///{db_path}\n"
        "INFINITESCRIBE_AUTO_MIGRATE=false\n",
        encoding="utf-8",
    )

    settings = Settings(_env_file=env_file)
    assert settings.data_dir == data_dir
    assert settings.storage_dir == storage_dir
    assert settings.resolved_database_url.database == str(db_path)
    assert settings.auto_migrate is False


async def test_lifespan_skips_auto_migration_when_disabled(tmp_path: Path) -> None:
    data_dir = tmp_path / "nested" / "no-migrate"
    settings = Settings(_env_file=None, data_dir=data_dir, auto_migrate=False)
    app = create_app(settings)

    with pytest.raises(OperationalError, match="no such table: files"):
        async with app.router.lifespan_context(app):
            pass

    assert data_dir.is_dir()
    assert settings.storage_dir.is_dir()
    async with app.state.session_factory() as session:
        tables = set(
            await session.scalars(text("SELECT name FROM sqlite_master WHERE type='table'"))
        )
    assert "alembic_version" not in tables


async def test_session_dependency_yields_an_async_session(app_settings: Settings) -> None:
    app = create_app(app_settings)
    async with aclosing(get_db_session(Request({"type": "http", "app": app}))) as sessions:
        session = await anext(sessions)

    assert isinstance(session, AsyncSession)


def test_example_environment_matches_defaults() -> None:
    settings = Settings(_env_file=None)
    example = read_example_environment()

    assert example["INFINITESCRIBE_APP_NAME"] == settings.app_name
    assert example["INFINITESCRIBE_API_V1_PREFIX"] == settings.api_v1_prefix
    assert example["INFINITESCRIBE_AUTO_MIGRATE"] == str(settings.auto_migrate).lower()
