from sqlalchemy import Select, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.project import Project

PROJECT_PAGE_SIZE = 12


async def list_projects(session: AsyncSession) -> list[Project]:
    """Return at most one page of projects in case-insensitive name order."""
    statement: Select[Project] = (
        select(Project).order_by(func.lower(Project.name), Project.id).limit(PROJECT_PAGE_SIZE)
    )
    return list(await session.scalars(statement))
