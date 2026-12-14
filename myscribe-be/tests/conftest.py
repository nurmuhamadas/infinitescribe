import asyncio
from collections.abc import AsyncIterator, Iterator
from pathlib import Path

# asyncpg ships no py.typed marker, so it is treated as untyped here.
import asyncpg  # type: ignore[import-untyped]
import pytest
from alembic import command
from alembic.config import Config
from httpx import ASGITransport, AsyncClient
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, async_sessionmaker

import app.models  # noqa: F401 - registers model modules with Base.metadata
from app.core.config import Settings
from app.db.base import Base
from app.db.session import create_database_engine
from app.main import create_app
from tests.support import CONFIGURED_ORIGIN, TEST_DATABASE_NAME

BACKEND_DIRECTORY = Path(__file__).resolve().parents[1]


@pytest.fixture
def settings() -> Settings:
    return Settings(cors_origins=[CONFIGURED_ORIGIN])


@pytest.fixture
async def client(settings: Settings) -> AsyncIterator[AsyncClient]:
    app = create_app(settings)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as http_client:
        yield http_client


@pytest.fixture(scope="session")
def test_settings() -> Settings:
    """Settings that point the application at the disposable test database."""
    return Settings(db_name=TEST_DATABASE_NAME)


@pytest.fixture(scope="session")
def alembic_config(test_settings: Settings) -> Config:
    """Alembic configuration aimed at the disposable test database."""
    config = Config(str(BACKEND_DIRECTORY / "alembic.ini"))
    config.set_main_option("prepend_sys_path", str(BACKEND_DIRECTORY))
    url = test_settings.database_url.render_as_string(hide_password=False)
    # ConfigParser interpolates "%", so escape it before storing the URL.
    config.set_main_option("sqlalchemy.url", url.replace("%", "%%"))
    return config


@pytest.fixture(scope="session")
def test_database(test_settings: Settings, alembic_config: Config) -> Iterator[Settings]:
    """Create and migrate ``myscribe_test`` for the session, then drop it."""
    asyncio.run(_create_database(test_settings))
    try:
        command.upgrade(alembic_config, "head")
        yield test_settings
    finally:
        asyncio.run(_drop_database(test_settings))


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
    session_factory = async_sessionmaker(db_engine, expire_on_commit=False)
    async with session_factory() as session:
        yield session


@pytest.fixture
async def db_client(test_database: Settings, db_engine: AsyncEngine) -> AsyncIterator[AsyncClient]:
    """The ASGI app wired to the test database, cleared after each test."""
    app = create_app(test_database)
    app.state.session_factory = async_sessionmaker(db_engine, expire_on_commit=False)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as http_client:
        yield http_client


async def _maintenance_connection(settings: Settings) -> asyncpg.Connection:
    """Connect to the maintenance database so databases can be created."""
    return await asyncpg.connect(
        host=settings.db_host,
        port=settings.db_port,
        user=settings.db_user,
        password=settings.db_password,
        database="postgres",
    )


async def _create_database(settings: Settings) -> None:
    connection = await _maintenance_connection(settings)
    try:
        await connection.execute(f'DROP DATABASE IF EXISTS "{TEST_DATABASE_NAME}" WITH (FORCE)')
        await connection.execute(f'CREATE DATABASE "{TEST_DATABASE_NAME}"')
    finally:
        await connection.close()


async def _drop_database(settings: Settings) -> None:
    connection = await _maintenance_connection(settings)
    try:
        await connection.execute(f'DROP DATABASE IF EXISTS "{TEST_DATABASE_NAME}" WITH (FORCE)')
    finally:
        await connection.close()


async def _truncate_application_tables(engine: AsyncEngine) -> None:
    """Clear every table registered on the base metadata between tests."""
    table_names = [table.name for table in Base.metadata.sorted_tables]
    if not table_names:
        return
    identifiers = ", ".join(f'"{name}"' for name in table_names)
    async with engine.begin() as connection:
        await connection.execute(text(f"TRUNCATE TABLE {identifiers} RESTART IDENTITY CASCADE"))
