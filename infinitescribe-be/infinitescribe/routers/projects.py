from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from infinitescribe.core.config import Settings
from infinitescribe.dependencies import get_app_settings, get_db_session, get_transcription_worker
from infinitescribe.schemas.project import (
    ProjectCreateRequest,
    ProjectListResponse,
    ProjectResponse,
    ProjectSort,
    ProjectUpdateRequest,
)
from infinitescribe.services.files import schedule_deleted_files_cleanup
from infinitescribe.services.projects import (
    InvalidCursorError,
    ProjectWithCounts,
    create_project,
    delete_project,
    get_project,
    list_projects,
    update_project,
)
from infinitescribe.services.worker import TranscriptionWorker

router = APIRouter(prefix="/projects", tags=["projects"])


def _to_project_response(item: ProjectWithCounts) -> ProjectResponse:
    project = item.project
    return ProjectResponse(
        id=project.id,
        name=project.name,
        description=project.description,
        folder_count=item.folder_count,
        file_count=item.file_count,
        created_at=project.created_at,
        updated_at=project.updated_at,
    )


@router.get("", summary="List projects")
async def read_projects(
    session: Annotated[AsyncSession, Depends(get_db_session)],
    q: str | None = None,
    sort: ProjectSort = ProjectSort.NAME_ASC,
    cursor: str | None = None,
) -> ProjectListResponse:
    try:
        page = await list_projects(session, q=q, sort=sort, cursor=cursor)
    except InvalidCursorError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid cursor",
        ) from exc
    return ProjectListResponse(
        items=[_to_project_response(item) for item in page.items],
        next_cursor=page.next_cursor,
        prev_cursor=page.prev_cursor,
    )


@router.get("/{project_id}", summary="Get project")
async def read_project(
    project_id: UUID,
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> ProjectResponse:
    item = await get_project(session, project_id)
    if item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found",
        )
    return _to_project_response(item)


@router.post("", status_code=status.HTTP_201_CREATED, summary="Create a project")
async def create_project_endpoint(
    payload: ProjectCreateRequest,
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> ProjectResponse:
    item = await create_project(
        session,
        name=payload.name,
        description=payload.description,
    )
    return _to_project_response(item)


@router.patch("/{project_id}", summary="Update a project")
async def update_project_endpoint(
    project_id: UUID,
    payload: ProjectUpdateRequest,
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> ProjectResponse:
    item = await update_project(
        session,
        project_id,
        changes=payload.model_dump(exclude_unset=True),
    )
    if item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found",
        )
    return _to_project_response(item)


@router.delete(
    "/{project_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a project",
)
async def delete_project_endpoint(
    project_id: UUID,
    session: Annotated[AsyncSession, Depends(get_db_session)],
    settings: Annotated[Settings, Depends(get_app_settings)],
    worker: Annotated[TranscriptionWorker | None, Depends(get_transcription_worker)],
) -> None:
    deleted_files = await delete_project(session, project_id)
    if deleted_files is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found",
        )
    schedule_deleted_files_cleanup(session, settings.storage_dir, deleted_files, worker=worker)
