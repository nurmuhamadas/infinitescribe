from uuid import UUID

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


async def create_project(
    session: AsyncSession,
    *,
    name: str,
    description: str | None,
) -> Project:
    """Persist a new Project and return it with database-generated defaults."""
    project = Project(name=name, description=description)
    session.add(project)
    await session.flush()
    await session.refresh(project)
    return project


async def get_project(session: AsyncSession, project_id: UUID) -> Project | None:
    """Return a single project by its primary key, or None when it does not exist."""
    return await session.get(Project, project_id)
