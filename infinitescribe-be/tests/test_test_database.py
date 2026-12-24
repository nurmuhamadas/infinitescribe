from pathlib import Path
from typing import Annotated

import pytest
from alembic.config import Config
from alembic.script import ScriptDirectory
from fastapi import Depends, FastAPI
from httpx import AsyncClient
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings
from app.dependencies import get_db_session
from tests.support import TEST_DATABASE_NAME


@pytest.mark.database
async def test_test_database_is_disposable_and_migrated(
    database_settings: Settings,
    db_session: AsyncSession,
    alembic_config: Config,
) -> None:
    db_list = (await db_session.execute(text("PRAGMA database_list"))).all()
    main_file = next(row[2] for row in db_list if row[1] == "main")
    assert Path(main_file).name == TEST_DATABASE_NAME
    assert Path(main_file) == database_settings.data_dir / TEST_DATABASE_NAME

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
        db_list = (await session.execute(text("PRAGMA database_list"))).all()
        main_file = next(row[2] for row in db_list if row[1] == "main")
        return {"name": Path(main_file).name}

    response = await database_client.get("/_database")

    assert response.status_code == 200
    assert response.json() == {"name": TEST_DATABASE_NAME}
