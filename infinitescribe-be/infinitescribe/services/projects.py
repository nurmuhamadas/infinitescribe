import base64
import binascii
import json
import re
from dataclasses import dataclass
from datetime import datetime
from typing import Any, Literal
from uuid import UUID

from sqlalchemy import ColumnElement, Select, func, select, tuple_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import InstrumentedAttribute

from infinitescribe.models.file import File
from infinitescribe.models.folder import Folder
from infinitescribe.models.project import Project
from infinitescribe.schemas.project import ProjectSort
from infinitescribe.services.files import DeletedFileRef

PROJECT_PAGE_SIZE = 12
_CURSOR_TOKEN_RE = re.compile(r"^[A-Za-z0-9_-]+=*$")


class InvalidCursorError(ValueError):
    """Raised when a pagination cursor is malformed or does not match the sort mode."""


@dataclass(frozen=True, slots=True)
class ProjectWithCounts:
    """A Project paired with its computed aggregate counts."""

    project: Project
    folder_count: int = 0
    file_count: int = 0


@dataclass(frozen=True, slots=True)
class ProjectPage:
    """A keyset-paginated slice of projects and its navigation cursors."""

    items: list[ProjectWithCounts]
    next_cursor: str | None
    prev_cursor: str | None


@dataclass(frozen=True, slots=True)
class _DecodedCursor:
    direction: Literal["next", "prev"]
    key: tuple[str, UUID] | tuple[datetime, UUID]


def _escape_like_pattern(value: str) -> str:
    return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def _is_name_sort(sort: ProjectSort) -> bool:
    return sort in (ProjectSort.NAME_ASC, ProjectSort.NAME_DESC)


def _is_desc_sort(sort: ProjectSort) -> bool:
    return sort in (ProjectSort.NAME_DESC, ProjectSort.CREATED_DESC)


def _sort_columns(
    sort: ProjectSort,
) -> tuple[ColumnElement[str] | InstrumentedAttribute[datetime], InstrumentedAttribute[UUID]]:
    if _is_name_sort(sort):
        return func.lower(Project.name), Project.id
    return Project.created_at, Project.id


def _item_key(project: Project, sort: ProjectSort) -> tuple[str, UUID] | tuple[datetime, UUID]:
    if _is_name_sort(sort):
        return project.name.lower(), project.id
    return project.created_at, project.id


def _encode_cursor(sort: ProjectSort, direction: Literal["next", "prev"], project: Project) -> str:
    value = project.name.lower() if _is_name_sort(sort) else project.created_at.isoformat()
    payload = {"sort": sort.value, "dir": direction, "id": str(project.id), "v": value}
    raw = json.dumps(payload, separators=(",", ":")).encode("utf-8")
    return base64.urlsafe_b64encode(raw).decode("ascii")


def _decode_cursor(token: str, expected_sort: ProjectSort) -> _DecodedCursor:
    if not token or not _CURSOR_TOKEN_RE.fullmatch(token):
        raise InvalidCursorError
    padded = token + "=" * ((-len(token)) % 4)
    try:
        raw = base64.urlsafe_b64decode(padded.encode("ascii"))
        payload = json.loads(raw.decode("utf-8"))
    except (binascii.Error, UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise InvalidCursorError from exc

    if not isinstance(payload, dict) or set(payload) != {"sort", "dir", "id", "v"}:
        raise InvalidCursorError
    if payload["sort"] != expected_sort.value:
        raise InvalidCursorError

    direction = payload["dir"]
    if direction not in ("next", "prev"):
        raise InvalidCursorError

    raw_id = payload["id"]
    raw_value = payload["v"]
    if not isinstance(raw_id, str) or not isinstance(raw_value, str):
        raise InvalidCursorError

    try:
        project_id = UUID(raw_id)
    except ValueError as exc:
        raise InvalidCursorError from exc

    if _is_name_sort(expected_sort):
        return _DecodedCursor(direction=direction, key=(raw_value, project_id))

    try:
        created_at = datetime.fromisoformat(raw_value)
    except ValueError as exc:
        raise InvalidCursorError from exc
    if created_at.tzinfo is None:
        raise InvalidCursorError
    return _DecodedCursor(direction=direction, key=(created_at, project_id))


async def _has_adjacent(
    session: AsyncSession,
    base_statement: Select[tuple[Project]],
    keyset: ColumnElement[Any],
    *,
    is_greater: bool,
    key: tuple[str, UUID] | tuple[datetime, UUID],
) -> bool:
    predicate = keyset > key if is_greater else keyset < key
    probe = base_statement.with_only_columns(Project.id).where(predicate).limit(1)
    return (await session.scalar(probe)) is not None


async def _count_by_project(
    session: AsyncSession,
    model: type[Folder] | type[File],
    project_ids: list[UUID],
) -> dict[UUID, int]:
    if not project_ids:
        return {}
    statement = (
        select(model.project_id, func.count(model.id))
        .where(model.project_id.in_(project_ids))
        .group_by(model.project_id)
    )
    rows = (await session.execute(statement)).all()
    return {project_id: int(count) for project_id, count in rows}


async def _count_project_children(
    session: AsyncSession,
    model: type[Folder] | type[File],
    project_id: UUID,
) -> int:
    count = await session.scalar(select(func.count(model.id)).where(model.project_id == project_id))
    return int(count or 0)


async def list_projects(
    session: AsyncSession,
    *,
    q: str | None = None,
    sort: ProjectSort = ProjectSort.NAME_ASC,
    cursor: str | None = None,
) -> ProjectPage:
    """Return a keyset-paginated page of projects matching the query and sort order."""
    base_statement: Select[tuple[Project]] = select(Project)
    if q is not None:
        trimmed = q.strip()
        if trimmed:
            escaped = _escape_like_pattern(trimmed)
            base_statement = base_statement.where(Project.name.ilike(f"%{escaped}%", escape="\\"))

    decoded = _decode_cursor(cursor, sort) if cursor is not None else None
    primary_col, id_col = _sort_columns(sort)
    keyset = tuple_(primary_col, id_col)
    is_desc = _is_desc_sort(sort)
    is_prev = decoded is not None and decoded.direction == "prev"

    statement = base_statement
    if decoded is not None:
        after_greater = not is_desc
        filter_greater = not after_greater if is_prev else after_greater
        statement = statement.where(
            keyset > decoded.key if filter_greater else keyset < decoded.key
        )

    query_desc = not is_desc if is_prev else is_desc
    order_clauses = (
        (primary_col.desc(), id_col.desc()) if query_desc else (primary_col.asc(), id_col.asc())
    )
    rows: list[Project] = list(
        await session.scalars(statement.order_by(*order_clauses).limit(PROJECT_PAGE_SIZE + 1))
    )

    has_more = len(rows) > PROJECT_PAGE_SIZE
    page_rows = rows[:PROJECT_PAGE_SIZE]
    items = list(reversed(page_rows)) if is_prev else page_rows
    has_other_side = False
    if items and (is_prev or decoded is not None):
        probe_item = items[-1] if is_prev else items[0]
        probe_greater = (not is_desc) if is_prev else is_desc
        has_other_side = await _has_adjacent(
            session,
            base_statement,
            keyset,
            is_greater=probe_greater,
            key=_item_key(probe_item, sort),
        )
    has_next = has_other_side if is_prev else has_more
    has_prev = has_more if is_prev else has_other_side

    project_ids = [project.id for project in items]
    folder_counts = await _count_by_project(session, Folder, project_ids)
    file_counts = await _count_by_project(session, File, project_ids)
    counted_items = [
        ProjectWithCounts(
            project=project,
            folder_count=folder_counts.get(project.id, 0),
            file_count=file_counts.get(project.id, 0),
        )
        for project in items
    ]

    return ProjectPage(
        items=counted_items,
        next_cursor=_encode_cursor(sort, "next", items[-1]) if has_next and items else None,
        prev_cursor=_encode_cursor(sort, "prev", items[0]) if has_prev and items else None,
    )


async def create_project(
    session: AsyncSession,
    *,
    name: str,
    description: str | None,
) -> ProjectWithCounts:
    """Persist a new Project and return it with database-generated defaults."""
    project = Project(name=name, description=description)
    session.add(project)
    await session.flush()
    await session.refresh(project)
    return ProjectWithCounts(project=project, folder_count=0)


async def _attach_counts(session: AsyncSession, project: Project) -> ProjectWithCounts:
    folder_count = await _count_project_children(session, Folder, project.id)
    file_count = await _count_project_children(session, File, project.id)
    return ProjectWithCounts(project=project, folder_count=folder_count, file_count=file_count)


async def get_project(session: AsyncSession, project_id: UUID) -> ProjectWithCounts | None:
    """Return a single project with its folder and file counts, or None when it does not exist."""
    project = await session.get(Project, project_id)
    if project is None:
        return None
    return await _attach_counts(session, project)


async def update_project(
    session: AsyncSession,
    project_id: UUID,
    *,
    changes: dict[str, Any],
) -> ProjectWithCounts | None:
    """Apply partial updates to an existing Project, or return None if missing."""
    project = await session.get(Project, project_id)
    if project is None:
        return None
    for field, value in changes.items():
        setattr(project, field, value)
    await session.flush()
    await session.refresh(project)
    return await _attach_counts(session, project)


async def delete_project(session: AsyncSession, project_id: UUID) -> list[DeletedFileRef] | None:
    """Delete an existing Project by primary key, returning deleted File refs or None if missing."""
    project = await session.get(Project, project_id)
    if project is None:
        return None
    file_rows = (
        await session.execute(
            select(File.id, File.storage_key).where(File.project_id == project_id)
        )
    ).all()
    deleted_files = [
        DeletedFileRef(id=file_id, storage_key=storage_key) for file_id, storage_key in file_rows
    ]
    await session.delete(project)
    await session.flush()
    return deleted_files
