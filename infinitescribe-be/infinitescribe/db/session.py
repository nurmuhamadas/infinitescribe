from pathlib import Path
from typing import Protocol

from alembic import command
from alembic.config import Config
from sqlalchemy import event
from sqlalchemy.engine import URL, Connection
from sqlalchemy.ext.asyncio import AsyncEngine, create_async_engine

from infinitescribe.core.config import Settings, sqlite_database_path

SQLITE_BUSY_TIMEOUT_MS = 5000
BACKEND_ROOT = Path(__file__).resolve().parents[2]


def ensure_sqlite_parent_dir(url: URL) -> None:
    """Create parent directories for a file-backed SQLite database URL if missing."""
    db_path = sqlite_database_path(url)
    if db_path is not None:
        db_path.parent.mkdir(parents=True, exist_ok=True)


class _CursorLike(Protocol):
    def execute(self, statement: str, /) -> object: ...
    def close(self) -> None: ...


class _DBAPIConnectionLike(Protocol):
    def cursor(self) -> _CursorLike: ...


def _configure_sqlite_connection(
    dbapi_connection: _DBAPIConnectionLike,
    _connection_record: object,
) -> None:
    cursor = dbapi_connection.cursor()
    try:
        cursor.execute("PRAGMA journal_mode=WAL")
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.execute(f"PRAGMA busy_timeout={SQLITE_BUSY_TIMEOUT_MS}")
    finally:
        cursor.close()


def create_database_engine(settings: Settings) -> AsyncEngine:
    """Build the async SQLite engine with WAL, foreign keys, and busy timeout."""
    url = settings.resolved_database_url
    connect_args: dict[str, float] = {}
    if url.get_backend_name() == "sqlite":
        connect_args["timeout"] = SQLITE_BUSY_TIMEOUT_MS / 1000
    engine = create_async_engine(url, connect_args=connect_args)
    if url.get_backend_name() == "sqlite":
        event.listen(engine.sync_engine, "connect", _configure_sqlite_connection)
    return engine


def _upgrade_head(connection: Connection) -> None:
    alembic_ini = BACKEND_ROOT / "alembic.ini"
    alembic_config = Config(str(alembic_ini)) if alembic_ini.is_file() else Config()
    if not alembic_ini.is_file():
        alembic_config.set_main_option(
            "script_location",
            str(Path(__file__).resolve().parent / "migrations"),
        )
    alembic_config.set_main_option("prepend_sys_path", str(BACKEND_ROOT))
    alembic_config.attributes["connection"] = connection
    command.upgrade(alembic_config, "head")


async def run_startup_migrations(engine: AsyncEngine) -> None:
    """Apply pending Alembic migrations to head over the given async engine."""
    async with engine.begin() as connection:
        await connection.run_sync(_upgrade_head)
