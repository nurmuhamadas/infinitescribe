import pytest
from alembic.config import Config
from alembic.script import ScriptDirectory
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from tests.support import TEST_DATABASE_NAME


@pytest.mark.database
async def test_test_database_is_disposable_and_migrated(
    db_session: AsyncSession,
    alembic_config: Config,
) -> None:
    database = await db_session.scalar(text("SELECT current_database()"))
    assert database == TEST_DATABASE_NAME

    # The query fails if Alembic never created its version table. Once
    # revisions exist, this also proves the test database is at head.
    revision = await db_session.scalar(text("SELECT version_num FROM alembic_version"))
    head = ScriptDirectory.from_config(alembic_config).get_current_head()
    assert revision == head
