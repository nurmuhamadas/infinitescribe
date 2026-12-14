from sqlalchemy import Select, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.project import Project

PROJECT_PAGE_SIZE = 12


def build_list_projects_query() -> Select[Project]:
    """Select the first page of projects in case-insensitive name order."""
    return select(Project).order_by(func.lower(Project.name), Project.id).limit(PROJECT_PAGE_SIZE)


async def list_projects(session: AsyncSession) -> list[Project]:
    """Return at most one page of projects."""
    return list(await session.scalars(build_list_projects_query()))
