import asyncio
from collections.abc import AsyncIterable
from pathlib import Path
from typing import Annotated, NoReturn
from uuid import UUID

from fastapi import APIRouter, Depends, Form, Request, UploadFile, status
from fastapi.responses import FileResponse as FastAPIFileResponse
from fastapi.responses import Response
from fastapi.sse import EventSourceResponse, ServerSentEvent
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from infinitescribe.core.config import Settings
from infinitescribe.core.errors import ApiError
from infinitescribe.dependencies import (
    get_app_settings,
    get_db_session,
    get_media_probe,
    get_model_cache_inspector,
    get_transcription_worker,
    register_post_commit,
)
from infinitescribe.models.file import File
from infinitescribe.models.project import Project
from infinitescribe.schemas.file import (
    ExportTranscriptRequest,
    FileDetailResponse,
    FileLanguage,
    FileResponse,
    FileUpdateRequest,
    SegmentResponse,
    SegmentUpdateRequest,
)
from infinitescribe.schemas.system import TranscriptionModel
from infinitescribe.services.export import build_export_payload
from infinitescribe.services.file_events import FileEventBroker, build_file_status_event
from infinitescribe.services.files import (
    FileNotCompletedError,
    FileNotFailedError,
    FileNotFoundError,
    FileTooLargeError,
    FolderNotFoundError,
    IncompatibleLanguageModelError,
    ModelUnavailableError,
    ProjectNotFoundError,
    SegmentNotFoundError,
    UnsupportedMediaFormatError,
    create_file,
    delete_file,
    get_completed_file_with_segments,
    get_file,
    get_file_with_segments,
    list_files,
    retry_file,
    schedule_deleted_files_cleanup,
    update_file,
    update_segment,
)
from infinitescribe.services.media import InvalidMediaError, MediaProbe, ModelCacheInspector
from infinitescribe.services.worker import TranscriptionWorker

router = APIRouter(prefix="/projects/{project_id}/files", tags=["files"])


def _raise_not_found(
    exc: ProjectNotFoundError | FolderNotFoundError | FileNotFoundError | SegmentNotFoundError,
) -> NoReturn:
    if isinstance(exc, ProjectNotFoundError):
        detail = "Project not found"
        error_code = "PROJECT_NOT_FOUND"
    elif isinstance(exc, FolderNotFoundError):
        detail = "Folder not found"
        error_code = "FOLDER_NOT_FOUND"
    elif isinstance(exc, SegmentNotFoundError):
        detail = "Segment not found"
        error_code = "SEGMENT_NOT_FOUND"
    else:
        detail = "File not found"
        error_code = "FILE_NOT_FOUND"
    raise ApiError(
        status_code=status.HTTP_404_NOT_FOUND,
        detail=detail,
        error_code=error_code,
    ) from exc


def _publish_and_enqueue_after_commit(
    request: Request,
    worker: TranscriptionWorker | None,
    session: AsyncSession,
    file_record: File,
) -> None:
    broker: FileEventBroker | None = getattr(request.app.state, "file_event_broker", None)
    event = build_file_status_event(file_record)
    file_id = file_record.id

    def _on_commit() -> None:
        if broker is not None:
            broker.publish(event)
        if worker is not None:
            worker.enqueue(file_id)

    register_post_commit(session, _on_commit)


async def _ensure_project_exists(project_id: UUID, request: Request) -> None:
    session_factory: async_sessionmaker[AsyncSession] = request.app.state.session_factory
    async with session_factory() as session:
        if await session.get(Project, project_id) is None:
            raise ApiError(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Project not found",
                error_code="PROJECT_NOT_FOUND",
            )


@router.get(
    "/events",
    response_class=EventSourceResponse,
    dependencies=[Depends(_ensure_project_exists)],
    summary="Stream live File status and progress events for a Project",
)
async def stream_file_events(
    project_id: UUID,
    request: Request,
) -> AsyncIterable[ServerSentEvent]:
    broker: FileEventBroker = request.app.state.file_event_broker
    async with broker.subscribe(project_id) as queue:
        yield ServerSentEvent(comment="connected")
        while True:
            event = await queue.get()
            if event is None:
                break
            yield ServerSentEvent(data=event, event="file_status")


@router.get("", summary="List or search files in a project root or folder")
async def read_files(
    project_id: UUID,
    session: Annotated[AsyncSession, Depends(get_db_session)],
    folder_id: UUID | None = None,
    q: str | None = None,
) -> list[FileResponse]:
    try:
        files = await list_files(session, project_id, folder_id=folder_id, q=q)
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
    worker: Annotated[TranscriptionWorker | None, Depends(get_transcription_worker)],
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
        raise ApiError(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail=str(exc),
            error_code=exc.error_code,
            error_params=exc.error_params,
        ) from exc
    except (UnsupportedMediaFormatError, ModelUnavailableError) as exc:
        raise ApiError(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(exc),
            error_code=exc.error_code,
            error_params=exc.error_params,
        ) from exc
    except (IncompatibleLanguageModelError, InvalidMediaError) as exc:
        raise ApiError(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(exc),
            error_code=exc.error_code,
        ) from exc

    _publish_and_enqueue_after_commit(request, worker, session, created)

    return FileResponse.model_validate(created)


@router.get("/{file_id}", summary="Get a single file and its ordered transcript segments")
async def read_file_detail(
    project_id: UUID,
    file_id: UUID,
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> FileDetailResponse:
    try:
        file_record, segments = await get_file_with_segments(
            session, project_id=project_id, file_id=file_id
        )
    except (ProjectNotFoundError, FileNotFoundError) as exc:
        _raise_not_found(exc)

    base = FileResponse.model_validate(file_record)
    return FileDetailResponse(
        **base.model_dump(),
        segments=[SegmentResponse.model_validate(seg) for seg in segments],
    )


@router.post("/{file_id}/retry", summary="Retry a failed file transcription")
async def retry_file_endpoint(
    project_id: UUID,
    file_id: UUID,
    request: Request,
    session: Annotated[AsyncSession, Depends(get_db_session)],
    worker: Annotated[TranscriptionWorker | None, Depends(get_transcription_worker)],
) -> FileResponse:
    try:
        retried = await retry_file(session, project_id=project_id, file_id=file_id)
    except (ProjectNotFoundError, FileNotFoundError) as exc:
        _raise_not_found(exc)
    except FileNotFailedError as exc:
        raise ApiError(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
            error_code=exc.error_code,
            error_params=exc.error_params,
        ) from exc

    _publish_and_enqueue_after_commit(request, worker, session, retried)
    return FileResponse.model_validate(retried)


async def _resolve_stored_file(
    session: AsyncSession,
    settings: Settings,
    *,
    project_id: UUID,
    file_id: UUID,
) -> tuple[File, Path]:
    try:
        file_record = await get_file(session, project_id=project_id, file_id=file_id)
    except (ProjectNotFoundError, FileNotFoundError) as exc:
        _raise_not_found(exc)

    storage_path = settings.storage_dir / file_record.storage_key
    if not await asyncio.to_thread(storage_path.is_file):
        raise ApiError(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Stored media file not found",
            error_code="STORED_MEDIA_NOT_FOUND",
        )
    return file_record, storage_path


@router.get("/{file_id}/audio", summary="Stream the stored media file with HTTP Range support")
async def stream_file_audio_endpoint(
    project_id: UUID,
    file_id: UUID,
    session: Annotated[AsyncSession, Depends(get_db_session)],
    settings: Annotated[Settings, Depends(get_app_settings)],
) -> FastAPIFileResponse:
    file_record, storage_path = await _resolve_stored_file(
        session, settings, project_id=project_id, file_id=file_id
    )
    return FastAPIFileResponse(
        path=storage_path,
        media_type=file_record.mime_type,
        headers={"Accept-Ranges": "bytes"},
    )


@router.get("/{file_id}/download", summary="Download the original stored media file")
async def download_file_endpoint(
    project_id: UUID,
    file_id: UUID,
    session: Annotated[AsyncSession, Depends(get_db_session)],
    settings: Annotated[Settings, Depends(get_app_settings)],
) -> FastAPIFileResponse:
    file_record, storage_path = await _resolve_stored_file(
        session, settings, project_id=project_id, file_id=file_id
    )
    download_filename = file_record.name.replace("\r", " ").replace("\n", " ")
    return FastAPIFileResponse(
        path=storage_path,
        media_type=file_record.mime_type,
        filename=download_filename,
        content_disposition_type="attachment",
    )


@router.post("/{file_id}/export", summary="Export a completed file's transcript")
async def export_transcript_endpoint(
    project_id: UUID,
    file_id: UUID,
    payload: ExportTranscriptRequest,
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> Response:
    try:
        file_record, segments = await get_completed_file_with_segments(
            session, project_id=project_id, file_id=file_id
        )
    except (ProjectNotFoundError, FileNotFoundError) as exc:
        _raise_not_found(exc)
    except FileNotCompletedError as exc:
        raise ApiError(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(exc),
            error_code=exc.error_code,
        ) from exc

    export_payload = build_export_payload(
        file_record.name,
        segments,
        formats=payload.formats,
        max_words=payload.max_words,
        max_duration=payload.max_duration,
        max_chars=payload.max_chars,
        sentence_aware=payload.sentence_aware,
    )
    safe_filename = export_payload.filename.replace("\\", "\\\\").replace('"', '\\"')
    return Response(
        content=export_payload.content,
        media_type=export_payload.media_type,
        headers={
            "Content-Disposition": f'attachment; filename="{safe_filename}"',
        },
    )


@router.patch("/{file_id}", summary="Rename or move a file within a project")
async def update_file_endpoint(
    project_id: UUID,
    file_id: UUID,
    payload: FileUpdateRequest,
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> FileResponse:
    try:
        updated = await update_file(
            session,
            project_id=project_id,
            file_id=file_id,
            name=payload.name,
            folder_id=payload.folder_id,
            update_folder="folder_id" in payload.model_fields_set,
        )
    except (ProjectNotFoundError, FolderNotFoundError, FileNotFoundError) as exc:
        _raise_not_found(exc)
    return FileResponse.model_validate(updated)


@router.patch("/{file_id}/segments/{segment_id}", summary="Update a transcript segment's text")
async def update_segment_endpoint(
    project_id: UUID,
    file_id: UUID,
    segment_id: UUID,
    payload: SegmentUpdateRequest,
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> SegmentResponse:
    try:
        updated = await update_segment(
            session,
            project_id=project_id,
            file_id=file_id,
            segment_id=segment_id,
            text=payload.text,
        )
    except (ProjectNotFoundError, FileNotFoundError, SegmentNotFoundError) as exc:
        _raise_not_found(exc)
    return SegmentResponse.model_validate(updated)


@router.delete(
    "/{file_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a file",
)
async def delete_file_endpoint(
    project_id: UUID,
    file_id: UUID,
    session: Annotated[AsyncSession, Depends(get_db_session)],
    settings: Annotated[Settings, Depends(get_app_settings)],
    worker: Annotated[TranscriptionWorker | None, Depends(get_transcription_worker)],
) -> None:
    try:
        deleted_ref = await delete_file(session, project_id=project_id, file_id=file_id)
    except (ProjectNotFoundError, FileNotFoundError) as exc:
        _raise_not_found(exc)
    schedule_deleted_files_cleanup(session, settings.storage_dir, [deleted_ref], worker=worker)
