from typing import Annotated, NoReturn
from uuid import UUID

from fastapi import APIRouter, Depends, Form, HTTPException, Request, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings
from app.dependencies import (
    get_app_settings,
    get_db_session,
    get_media_probe,
    get_model_cache_inspector,
)
from app.schemas.file import FileLanguage, FileResponse
from app.schemas.system import TranscriptionModel
from app.services.files import (
    FfmpegUnavailableError,
    FileNotFailedError,
    FileNotFoundError,
    FileTooLargeError,
    FolderNotFoundError,
    ModelUnavailableError,
    ProjectNotFoundError,
    UnsupportedMediaFormatError,
    create_file,
    list_files,
    retry_file,
)
from app.services.media import InvalidMediaError, MediaProbe, ModelCacheInspector

router = APIRouter(prefix="/projects/{project_id}/files", tags=["files"])


def _raise_not_found(
    exc: ProjectNotFoundError | FolderNotFoundError | FileNotFoundError,
) -> NoReturn:
    if isinstance(exc, ProjectNotFoundError):
        detail = "Project not found"
    elif isinstance(exc, FolderNotFoundError):
        detail = "Folder not found"
    else:
        detail = "File not found"
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=detail) from exc


def _enqueue_after_commit(request: Request, session: AsyncSession, file_id: UUID) -> None:
    worker = getattr(request.app.state, "transcription_worker", None)
    if worker is not None:
        callbacks = session.info.setdefault("post_commit", [])
        callbacks.append(lambda: worker.enqueue(file_id))


@router.get("", summary="List files in a project root or folder")
async def read_files(
    project_id: UUID,
    session: Annotated[AsyncSession, Depends(get_db_session)],
    folder_id: UUID | None = None,
) -> list[FileResponse]:
    try:
        files = await list_files(session, project_id, folder_id=folder_id)
    except (ProjectNotFoundError, FolderNotFoundError) as exc:
        _raise_not_found(exc)
    return [FileResponse.model_validate(item) for item in files]


@router.post("", status_code=status.HTTP_201_CREATED, summary="Upload a file to a project")
async def upload_file_endpoint(
    project_id: UUID,
    request: Request,
    file: UploadFile,
    language: Annotated[FileLanguage, Form()],
    model_name: Annotated[TranscriptionModel, Form()],
    session: Annotated[AsyncSession, Depends(get_db_session)],
    settings: Annotated[Settings, Depends(get_app_settings)],
    media_probe: Annotated[MediaProbe, Depends(get_media_probe)],
    model_inspector: Annotated[ModelCacheInspector, Depends(get_model_cache_inspector)],
    folder_id: Annotated[UUID | None, Form()] = None,
) -> FileResponse:
    try:
        created = await create_file(
            session,
            project_id=project_id,
            folder_id=folder_id,
            upload=file,
            language=language,
            model_name=model_name,
            storage_dir=settings.storage_dir,
            max_upload_size_bytes=settings.max_upload_size_bytes,
            media_probe=media_probe,
            model_inspector=model_inspector,
        )
    except (ProjectNotFoundError, FolderNotFoundError) as exc:
        _raise_not_found(exc)
    except FileTooLargeError as exc:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail=str(exc),
        ) from exc
    except (UnsupportedMediaFormatError, ModelUnavailableError, InvalidMediaError) as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(exc),
        ) from exc
    except FfmpegUnavailableError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc

    _enqueue_after_commit(request, session, created.id)

    return FileResponse.model_validate(created)


@router.post("/{file_id}/retry", summary="Retry a failed file transcription")
async def retry_file_endpoint(
    project_id: UUID,
    file_id: UUID,
    request: Request,
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> FileResponse:
    try:
        retried = await retry_file(session, project_id=project_id, file_id=file_id)
    except (ProjectNotFoundError, FileNotFoundError) as exc:
        _raise_not_found(exc)
    except FileNotFailedError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
        ) from exc

    _enqueue_after_commit(request, session, retried.id)
    return FileResponse.model_validate(retried)
