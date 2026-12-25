from uuid import UUID

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from infinitescribe.models.file import File
from infinitescribe.models.folder import Folder
from infinitescribe.models.project import Project
from infinitescribe.services.files import DeletedFileRef

MAX_FOLDER_DEPTH = 3


class ProjectNotFoundError(Exception):
    """Raised when the target Project does not exist."""


class FolderNotFoundError(Exception):
    """Raised when the target Folder does not exist in the Project."""


class ParentFolderNotFoundError(Exception):
    """Raised when the specified parent Folder does not exist in the Project."""


class FolderDepthLimitError(Exception):
    """Raised when creating or moving a Folder would exceed the maximum nesting depth."""


class FolderCycleError(Exception):
    """Raised when moving a Folder into itself or one of its descendants."""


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
    error_name = getattr(orig, "sqlite_errorname", None)
    if error_name == "SQLITE_CONSTRAINT_UNIQUE":
        return True
    return "UNIQUE constraint failed" in str(orig)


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


def _compute_subtree_height(
    root_id: UUID,
    children_by_parent: dict[UUID | None, list[UUID]],
) -> tuple[set[UUID], int]:
    """Return all descendant IDs of root_id and the 1-based height of its subtree."""
    descendants: set[UUID] = set()
    max_height = 1
    stack: list[tuple[UUID, int]] = [(root_id, 1)]
    while stack:
        current_id, height = stack.pop()
        if height > max_height:
            max_height = height
        for child_id in children_by_parent.get(current_id, ()):
            if child_id not in descendants:
                descendants.add(child_id)
                stack.append((child_id, height + 1))
    return descendants, max_height


def _compute_destination_depth(
    parent_id: UUID | None,
    parent_by_id: dict[UUID, UUID | None],
) -> int:
    """Return the 0-based depth of the destination parent (0 for Project root)."""
    depth = 0
    current_id = parent_id
    visited: set[UUID] = set()
    while current_id is not None and current_id not in visited:
        visited.add(current_id)
        depth += 1
        current_id = parent_by_id.get(current_id)
    return depth


async def _load_folder_tree(
    session: AsyncSession,
    project_id: UUID,
) -> tuple[dict[UUID, UUID | None], dict[UUID | None, list[UUID]]]:
    rows = (
        await session.execute(
            select(Folder.id, Folder.parent_id).where(Folder.project_id == project_id)
        )
    ).all()
    parent_by_id: dict[UUID, UUID | None] = {}
    children_by_parent: dict[UUID | None, list[UUID]] = {}
    for row_id, row_parent_id in rows:
        parent_by_id[row_id] = row_parent_id
        children_by_parent.setdefault(row_parent_id, []).append(row_id)
    return parent_by_id, children_by_parent


async def update_folder(
    session: AsyncSession,
    project_id: UUID,
    folder_id: UUID,
    *,
    name: str | None = None,
    parent_id: UUID | None = None,
    update_parent: bool = False,
) -> Folder:
    """Rename or move an existing Folder in a Project and return the updated row."""
    folder = await session.scalar(
        select(Folder).where(Folder.id == folder_id, Folder.project_id == project_id)
    )
    if folder is None:
        raise FolderNotFoundError

    if update_parent and parent_id != folder.parent_id:
        if parent_id == folder.id:
            raise FolderCycleError

        parent_by_id, children_by_parent = await _load_folder_tree(session, project_id)

        if parent_id is not None and parent_id not in parent_by_id:
            raise ParentFolderNotFoundError

        descendants, subtree_height = _compute_subtree_height(folder.id, children_by_parent)
        if parent_id is not None and parent_id in descendants:
            raise FolderCycleError

        destination_depth = _compute_destination_depth(parent_id, parent_by_id)
        if destination_depth + subtree_height > MAX_FOLDER_DEPTH:
            raise FolderDepthLimitError

        folder.parent_id = parent_id

    if name is not None:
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
) -> list[DeletedFileRef]:
    """Delete a Folder in a Project, returning descendant File refs for disk cleanup."""
    project_exists = await session.scalar(select(Project.id).where(Project.id == project_id))
    if project_exists is None:
        raise ProjectNotFoundError

    folder = await session.scalar(
        select(Folder).where(Folder.id == folder_id, Folder.project_id == project_id)
    )
    if folder is None:
        raise FolderNotFoundError

    _, children_by_parent = await _load_folder_tree(session, project_id)

    descendants, _ = _compute_subtree_height(folder.id, children_by_parent)
    affected_folder_ids = descendants | {folder.id}

    file_rows = (
        await session.execute(
            select(File.id, File.storage_key).where(
                File.project_id == project_id,
                File.folder_id.in_(affected_folder_ids),
            )
        )
    ).all()
    deleted_files = [
        DeletedFileRef(id=file_id, storage_key=storage_key) for file_id, storage_key in file_rows
    ]

    await session.delete(folder)
    await session.flush()
    return deleted_files
