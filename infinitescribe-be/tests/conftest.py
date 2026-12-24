import asyncio
from collections.abc import AsyncIterator, Iterator
from contextlib import asynccontextmanager
from pathlib import Path

# asyncpg ships no py.typed marker, so it is treated as untyped here.
import asyncpg  # type: ignore[import-untyped]
import pytest
from alembic import command
from alembic.config import Config
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, async_sessionmaker

import app.models  # noqa: F401 - registers model modules with Base.metadata
from app.core.config import Settings
from app.db.base import Base
from app.db.session import create_database_engine
from app.main import create_app
from tests.support import CONFIGURED_ORIGIN, MAINTENANCE_DATABASE_NAME, TEST_DATABASE_NAME

BACKEND_DIRECTORY = Path(__file__).resolve().parents[1]


@pytest.fixture
def app_settings() -> Settings:
    """Settings for the database-free app used by the existing tests."""
    return Settings(cors_origins=[CONFIGURED_ORIGIN])


@pytest.fixture
async def client(app_settings: Settings) -> AsyncIterator[AsyncClient]:
    app = create_app(app_settings)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as http_client:
        yield http_client


@pytest.fixture(scope="session")
def database_settings() -> Settings:
    """Settings that point the application at the disposable test database."""
    return Settings(db_name=TEST_DATABASE_NAME)


@pytest.fixture(scope="session")
def alembic_config(database_settings: Settings) -> Config:
    """Alembic configuration aimed at the disposable test database."""
    config = Config(str(BACKEND_DIRECTORY / "alembic.ini"))
    config.set_main_option("prepend_sys_path", str(BACKEND_DIRECTORY))
    config.attributes["database_url"] = database_settings.database_url.render_as_string(
        hide_password=False
    )
    return config


@pytest.fixture(scope="session")
def test_database(database_settings: Settings, alembic_config: Config) -> Iterator[Settings]:
    """Create and migrate ``infinitescribe_test`` for the session, then drop it."""
    asyncio.run(_create_database(database_settings))
    try:
        command.upgrade(alembic_config, "head")
        yield database_settings
    finally:
        asyncio.run(_drop_database(database_settings))


@pytest.fixture
async def db_engine(test_database: Settings) -> AsyncIterator[AsyncEngine]:
    """An engine on the test database that clears rows after each test."""
    engine = create_database_engine(test_database)
    try:
        yield engine
    finally:
        await _truncate_application_tables(engine)
        await engine.dispose()


@pytest.fixture
async def db_session(db_engine: AsyncEngine) -> AsyncIterator[AsyncSession]:
    """A session on the test database, cleared after each test."""
    # Direct-SQL tests assert on committed rows, so keep attributes loaded
    # instead of mirroring the app's default expire-on-commit.
    session_factory = async_sessionmaker(db_engine, expire_on_commit=False)
    async with session_factory() as session:
        yield session


@pytest.fixture
async def database_app(
    database_settings: Settings,
    db_engine: AsyncEngine,
) -> AsyncIterator[FastAPI]:
    """The app with its handlers bound to the disposable test database."""
    app = create_app(database_settings)
    # Reuse the fixture engine so the app and the between-test truncation share
    # one pool; the engine created by ``create_app`` never connects.
    app.state.session_factory = async_sessionmaker(db_engine, expire_on_commit=False)
    yield app


@pytest.fixture
async def database_client(database_app: FastAPI) -> AsyncIterator[AsyncClient]:
    """The ASGI client whose handlers use the disposable test database."""
    transport = ASGITransport(app=database_app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as http_client:
        yield http_client


@asynccontextmanager
async def _maintenance_connection(settings: Settings) -> AsyncIterator[asyncpg.Connection]:
    """Open a connection to the maintenance database for create/drop commands."""
    url = settings.database_url
    connection = await asyncpg.connect(
        host=url.host,
        port=url.port,
        user=url.username,
        password=url.password,
        database=MAINTENANCE_DATABASE_NAME,
    )
    try:
        yield connection
    finally:
        await connection.close()


async def _create_database(settings: Settings) -> None:
    await _drop_database(settings)
    async with _maintenance_connection(settings) as connection:
        await connection.execute(f'CREATE DATABASE "{settings.db_name}"')


async def _drop_database(settings: Settings) -> None:
    async with _maintenance_connection(settings) as connection:
        await connection.execute(f'DROP DATABASE IF EXISTS "{settings.db_name}" WITH (FORCE)')


async def _truncate_application_tables(engine: AsyncEngine) -> None:
    """Clear every table registered on the base metadata between tests."""
    # No models are registered yet, so this is a no-op until #12 adds Project.
    table_names = [table.name for table in Base.metadata.sorted_tables]
    if not table_names:
        return
    identifiers = ", ".join(f'"{name}"' for name in table_names)
    async with engine.begin() as connection:
        await connection.execute(text(f"TRUNCATE TABLE {identifiers} RESTART IDENTITY CASCADE"))
