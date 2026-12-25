from pathlib import Path
from typing import Annotated

import pytest
from alembic.config import Config
from alembic.script import ScriptDirectory
from fastapi import Depends, FastAPI
from httpx import AsyncClient
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from infinitescribe.core.config import Settings
from infinitescribe.dependencies import get_db_session
from tests.support import TEST_DATABASE_NAME


async def _main_database_path(session: AsyncSession) -> Path:
    db_list = (await session.execute(text("PRAGMA database_list"))).all()
    main_file = next(row[2] for row in db_list if row[1] == "main")
    return Path(main_file)


@pytest.mark.database
async def test_test_database_is_disposable_and_migrated(
    database_settings: Settings,
    db_session: AsyncSession,
    alembic_config: Config,
) -> None:
    main_path = await _main_database_path(db_session)
    assert main_path.name == TEST_DATABASE_NAME
    assert main_path == database_settings.data_dir / TEST_DATABASE_NAME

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
        main_path = await _main_database_path(session)
        return {"name": main_path.name}

    response = await database_client.get("/_database")

    assert response.status_code == 200
    assert response.json() == {"name": TEST_DATABASE_NAME}
