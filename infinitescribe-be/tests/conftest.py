from collections.abc import AsyncIterator, Iterator
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, async_sessionmaker

import infinitescribe.models  # noqa: F401 - registers model modules with Base.metadata
from infinitescribe.core.config import Settings
from infinitescribe.db.base import Base
from infinitescribe.db.session import create_database_engine, ensure_sqlite_parent_dir
from infinitescribe.main import create_app
from tests.support import CONFIGURED_ORIGIN, TEST_DATABASE_NAME

BACKEND_DIRECTORY = Path(__file__).resolve().parents[1]


@pytest.fixture
def app_settings(tmp_path: Path) -> Settings:
    """Settings for a lightweight app backed by a per-test temp directory."""
    return Settings(
        cors_origins=[CONFIGURED_ORIGIN],
        data_dir=tmp_path / "data",
        static_dir=tmp_path / "no-static",
    )


@pytest.fixture
async def client(app_settings: Settings) -> AsyncIterator[AsyncClient]:
    app = create_app(app_settings)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as http_client:
        yield http_client


@pytest.fixture(scope="session")
def database_settings(tmp_path_factory: pytest.TempPathFactory) -> Settings:
    """Settings that point the application at a disposable session SQLite file."""
    data_dir = tmp_path_factory.mktemp("infinitescribe-db")
    db_path = data_dir / TEST_DATABASE_NAME
    return Settings(
        data_dir=data_dir,
        database_url=f"sqlite+aiosqlite:///{db_path}",
        static_dir=data_dir / "no-static",
    )


@pytest.fixture(scope="session")
def alembic_config(database_settings: Settings) -> Config:
    """Alembic configuration aimed at the disposable test SQLite database."""
    config = Config(str(BACKEND_DIRECTORY / "alembic.ini"))
    config.set_main_option("prepend_sys_path", str(BACKEND_DIRECTORY))
    config.attributes["database_url"] = database_settings.resolved_database_url.render_as_string(
        hide_password=False
    )
    return config


@pytest.fixture(scope="session")
def test_database(database_settings: Settings, alembic_config: Config) -> Iterator[Settings]:
    """Create and migrate the temporary SQLite test database for the session."""
    ensure_sqlite_parent_dir(database_settings.resolved_database_url)
    command.upgrade(alembic_config, "head")
    yield database_settings


@pytest.fixture
async def db_engine(test_database: Settings) -> AsyncIterator[AsyncEngine]:
    """An engine on the test SQLite database that clears rows after each test."""
    engine = create_database_engine(test_database)
    try:
        yield engine
    finally:
        await _clear_application_tables(engine)
        await engine.dispose()


@pytest.fixture
async def db_session(db_engine: AsyncEngine) -> AsyncIterator[AsyncSession]:
    """A session on the test SQLite database, cleared after each test."""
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
    """The app with its handlers bound to the disposable test SQLite database."""
    app = create_app(database_settings)
    # Reuse the fixture engine so the app and the between-test cleanup share
    # one pool; the engine created by ``create_app`` never connects.
    app.state.session_factory = async_sessionmaker(db_engine, expire_on_commit=False)
    yield app


@pytest.fixture
async def database_client(database_app: FastAPI) -> AsyncIterator[AsyncClient]:
    """The ASGI client whose handlers use the disposable test SQLite database."""
    transport = ASGITransport(app=database_app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as http_client:
        yield http_client


async def _clear_application_tables(engine: AsyncEngine) -> None:
    """Clear every table registered on the base metadata between tests."""
    # Delete child tables before parents to satisfy foreign key constraints.
    tables = list(reversed(Base.metadata.sorted_tables))
    if not tables:
        return
    async with engine.begin() as connection:
        for table in tables:
            await connection.execute(table.delete())
