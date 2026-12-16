from uuid import UUID

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.folder import Folder
from app.models.project import Project

MAX_FOLDER_DEPTH = 3
_PG_UNIQUE_VIOLATION = "23505"


class ProjectNotFoundError(Exception):
    """Raised when the target Project does not exist."""


class FolderNotFoundError(Exception):
    """Raised when the target Folder does not exist in the Project."""


class ParentFolderNotFoundError(Exception):
    """Raised when the specified parent Folder does not exist in the Project."""


class FolderDepthLimitError(Exception):
    """Raised when creating a Folder would exceed the maximum nesting depth."""


class DuplicateFolderNameError(Exception):
    """Raised when a sibling Folder with the same case-insensitive name already exists."""


async def list_folders(session: AsyncSession, project_id: UUID) -> list[Folder] | None:
    """Return all Folders in a Project newest-first, or None if the Project does not exist."""
    project_exists = await session.scalar(select(Project.id).where(Project.id == project_id))
    if project_exists is None:
        return None

    statement = (
        select(Folder)
        .where(Folder.project_id == project_id)
        .order_by(Folder.created_at.desc(), Folder.id.desc())
    )
    return list(await session.scalars(statement))


async def _get_folder_depth(
    session: AsyncSession,
    project_id: UUID,
    folder_id: UUID,
) -> int | None:
    """Return the 1-based depth of a Folder in the given Project, or None if missing."""
    depth = 0
    current_id: UUID | None = folder_id
    while current_id is not None:
        folder = await session.get(Folder, current_id)
        if folder is None or folder.project_id != project_id:
            return None
        depth += 1
        current_id = folder.parent_id
    return depth


def _is_unique_violation(exc: IntegrityError) -> bool:
    orig = exc.orig
    if orig is None:
        return False
    sqlstate = getattr(orig, "sqlstate", None) or getattr(orig, "pgcode", None)
    return sqlstate == _PG_UNIQUE_VIOLATION


async def create_folder(
    session: AsyncSession,
    project_id: UUID,
    *,
    name: str,
    parent_id: UUID | None,
) -> Folder:
    """Persist a new Folder inside a Project and return it with database-generated defaults."""
    project_exists = await session.scalar(select(Project.id).where(Project.id == project_id))
    if project_exists is None:
        raise ProjectNotFoundError

    if parent_id is not None:
        parent_depth = await _get_folder_depth(session, project_id, parent_id)
        if parent_depth is None:
            raise ParentFolderNotFoundError
        if parent_depth >= MAX_FOLDER_DEPTH:
            raise FolderDepthLimitError

    folder = Folder(project_id=project_id, parent_id=parent_id, name=name)
    try:
        async with session.begin_nested():
            session.add(folder)
            await session.flush()
    except IntegrityError as exc:
        if _is_unique_violation(exc):
            raise DuplicateFolderNameError from exc
        raise

    await session.refresh(folder)
    return folder


async def rename_folder(
    session: AsyncSession,
    project_id: UUID,
    folder_id: UUID,
    *,
    name: str,
) -> Folder:
    """Rename an existing Folder in a Project and return the updated row."""
    folder = await session.scalar(
        select(Folder).where(Folder.id == folder_id, Folder.project_id == project_id)
    )
    if folder is None:
        raise FolderNotFoundError

    folder.name = name
    try:
        async with session.begin_nested():
            await session.flush()
    except IntegrityError as exc:
        if _is_unique_violation(exc):
            raise DuplicateFolderNameError from exc
        raise

    await session.refresh(folder)
    return folder


async def delete_folder(
    session: AsyncSession,
    project_id: UUID,
    folder_id: UUID,
) -> None:
    """Delete a Folder in a Project, cascading to any descendant Folders."""
    project_exists = await session.scalar(select(Project.id).where(Project.id == project_id))
    if project_exists is None:
        raise ProjectNotFoundError

    folder = await session.scalar(
        select(Folder).where(Folder.id == folder_id, Folder.project_id == project_id)
    )
    if folder is None:
        raise FolderNotFoundError

    await session.delete(folder)
    await session.flush()
