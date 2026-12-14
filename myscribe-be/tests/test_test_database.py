from typing import Annotated

import pytest
from alembic.config import Config
from alembic.script import ScriptDirectory
from fastapi import Depends, FastAPI
from httpx import AsyncClient
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies import get_db_session
from tests.support import TEST_DATABASE_NAME


@pytest.mark.database
async def test_test_database_is_disposable_and_migrated(
    db_session: AsyncSession,
    alembic_config: Config,
) -> None:
    database = await db_session.scalar(text("SELECT current_database()"))
    assert database == TEST_DATABASE_NAME

    # The query fails if Alembic never created its version table. ``head`` is
    # None until #12 adds a revision, at which point this also proves the test
    # database is migrated to head.
    revision = await db_session.scalar(text("SELECT version_num FROM alembic_version"))
    head = ScriptDirectory.from_config(alembic_config).get_current_head()
    assert revision == head


@pytest.mark.database
async def test_database_client_serves_handlers_from_the_test_database(
    database_app: FastAPI,
    database_client: AsyncClient,
) -> None:
    @database_app.get("/_database")
    async def read_database(
        session: Annotated[AsyncSession, Depends(get_db_session)],
    ) -> dict[str, str]:
        database = await session.scalar(text("SELECT current_database()"))
        return {"name": str(database)}

    response = await database_client.get("/_database")

    assert response.status_code == 200
    assert response.json() == {"name": TEST_DATABASE_NAME}
