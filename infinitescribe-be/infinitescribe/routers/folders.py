from typing import Annotated, NoReturn
from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from infinitescribe.core.config import Settings
from infinitescribe.core.errors import ApiError
from infinitescribe.dependencies import get_app_settings, get_db_session, get_transcription_worker
from infinitescribe.schemas.folder import FolderCreateRequest, FolderResponse, FolderUpdateRequest
from infinitescribe.services.files import schedule_deleted_files_cleanup
from infinitescribe.services.folders import (
    MAX_FOLDER_DEPTH,
    DuplicateFolderNameError,
    FolderCycleError,
    FolderDepthLimitError,
    FolderNotFoundError,
    ParentFolderNotFoundError,
    ProjectNotFoundError,
    create_folder,
    delete_folder,
    list_folders,
    update_folder,
)
from infinitescribe.services.worker import TranscriptionWorker

router = APIRouter(prefix="/projects/{project_id}/folders", tags=["folders"])


def _raise_project_not_found(exc: ProjectNotFoundError | None = None) -> NoReturn:
    error = ApiError(
        status_code=status.HTTP_404_NOT_FOUND,
        detail="Project not found",
        error_code="PROJECT_NOT_FOUND",
    )
    if exc is not None:
        raise error from exc
    raise error


def _raise_duplicate_folder_name(exc: DuplicateFolderNameError) -> NoReturn:
    raise ApiError(
        status_code=status.HTTP_409_CONFLICT,
        detail="A folder with this name already exists here",
        error_code="DUPLICATE_FOLDER_NAME",
    ) from exc


def _raise_folder_depth_limit(exc: FolderDepthLimitError) -> NoReturn:
    raise ApiError(
        status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
        detail=f"Folders cannot be nested more than {MAX_FOLDER_DEPTH} levels deep",
        error_code="FOLDER_DEPTH_LIMIT",
        error_params={"max_depth": MAX_FOLDER_DEPTH},
    ) from exc


@router.get("", summary="List folders in a project")
async def read_folders(
    project_id: UUID,
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> list[FolderResponse]:
    folders = await list_folders(session, project_id)
    if folders is None:
        _raise_project_not_found()
    return [FolderResponse.model_validate(folder) for folder in folders]


@router.post("", status_code=status.HTTP_201_CREATED, summary="Create a folder in a project")
async def create_folder_endpoint(
    project_id: UUID,
    payload: FolderCreateRequest,
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> FolderResponse:
    try:
        folder = await create_folder(
            session,
            project_id,
            name=payload.name,
            parent_id=payload.parent_id,
        )
    except ProjectNotFoundError as exc:
        _raise_project_not_found(exc)
    except ParentFolderNotFoundError as exc:
        raise ApiError(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Parent folder not found",
            error_code="PARENT_FOLDER_NOT_FOUND",
        ) from exc
    except FolderDepthLimitError as exc:
        _raise_folder_depth_limit(exc)
    except DuplicateFolderNameError as exc:
        _raise_duplicate_folder_name(exc)
    return FolderResponse.model_validate(folder)


@router.patch("/{folder_id}", summary="Rename or move a folder")
async def update_folder_endpoint(
    project_id: UUID,
    folder_id: UUID,
    payload: FolderUpdateRequest,
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> FolderResponse:
    try:
        folder = await update_folder(
            session,
            project_id,
            folder_id,
            name=payload.name,
            parent_id=payload.parent_id,
            update_parent="parent_id" in payload.model_fields_set,
        )
    except FolderNotFoundError as exc:
        raise ApiError(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Folder not found",
            error_code="FOLDER_NOT_FOUND",
        ) from exc
    except ParentFolderNotFoundError as exc:
        raise ApiError(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Parent folder not found",
            error_code="PARENT_FOLDER_NOT_FOUND",
        ) from exc
    except FolderCycleError as exc:
        raise ApiError(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="Cannot move a folder into itself or its descendants",
            error_code="FOLDER_CYCLE",
        ) from exc
    except FolderDepthLimitError as exc:
        _raise_folder_depth_limit(exc)
    except DuplicateFolderNameError as exc:
        _raise_duplicate_folder_name(exc)
    return FolderResponse.model_validate(folder)


@router.delete(
    "/{folder_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a folder in a project",
)
async def delete_folder_endpoint(
    project_id: UUID,
    folder_id: UUID,
    session: Annotated[AsyncSession, Depends(get_db_session)],
    settings: Annotated[Settings, Depends(get_app_settings)],
    worker: Annotated[TranscriptionWorker | None, Depends(get_transcription_worker)],
) -> None:
    try:
        deleted_files = await delete_folder(session, project_id, folder_id)
    except ProjectNotFoundError as exc:
        _raise_project_not_found(exc)
    except FolderNotFoundError as exc:
        raise ApiError(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Folder not found",
            error_code="FOLDER_NOT_FOUND",
        ) from exc
    schedule_deleted_files_cleanup(session, settings.storage_dir, deleted_files, worker=worker)
