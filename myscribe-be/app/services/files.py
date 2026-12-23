import asyncio
import logging
import os
import time
from collections.abc import Iterable
from dataclasses import dataclass
from pathlib import Path
from uuid import UUID

from fastapi import UploadFile
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies import register_post_commit
from app.models.file import File
from app.models.folder import Folder
from app.models.project import Project
from app.models.segment import Segment
from app.schemas.file import FileLanguage, FileStatus
from app.schemas.system import TranscriptionModel
from app.services.media import InvalidMediaError, MediaProbe, ModelCacheInspector

SUPPORTED_MEDIA_EXTENSIONS = frozenset(
    {"mp3", "wav", "m4a", "ogg", "flac", "aac", "webm", "mp4", "mov", "mkv"}
)
YUE_SUPPORTED_MODELS = frozenset({TranscriptionModel.LARGE_V3, TranscriptionModel.LARGE_V3_TURBO})
_UPLOAD_CHUNK_SIZE = 1024 * 1024  # 1 MB

logger = logging.getLogger(__name__)


@dataclass(frozen=True, slots=True)
class DeletedFileRef:
    """Identifier and disk key for a File whose row was deleted in a transaction."""

    id: UUID
    storage_key: str


class ProjectNotFoundError(LookupError):
    """Raised when the target Project does not exist."""


class FolderNotFoundError(LookupError):
    """Raised when the target Folder does not exist in the Project."""


class FileNotFoundError(LookupError):
    """Raised when the target File does not exist in the Project."""


class SegmentNotFoundError(LookupError):
    """Raised when the target Segment does not exist in the File."""


class FileNotFailedError(ValueError):
    """Raised when retrying a File whose status is not 'failed'."""


class FileNotCompletedError(ValueError):
    """Raised when exporting a Transcript for a File whose status is not 'completed'."""


class UnsupportedMediaFormatError(ValueError):
    """Raised when the uploaded filename is missing or has an unsupported extension."""


class FileTooLargeError(ValueError):
    """Raised when the uploaded media exceeds the configured size limit."""


class FfmpegUnavailableError(RuntimeError):
    """Raised when ffmpeg/ffprobe is not available on the host."""


class ModelUnavailableError(ValueError):
    """Raised when the requested Transcription Model is not locally cached."""


class IncompatibleLanguageModelError(ValueError):
    """Raised when the requested language is not supported by the Transcription Model."""


def generate_uuidv7() -> UUID:
    """Generate an RFC 9562 UUIDv7."""
    timestamp_ms = time.time_ns() // 1_000_000
    rand_bytes = os.urandom(10)
    value = (timestamp_ms & 0xFFFFFFFFFFFF) << 80
    value |= 0x7 << 76
    value |= (int.from_bytes(rand_bytes[:2], "big") & 0x0FFF) << 64
    value |= 0x2 << 62
    value |= int.from_bytes(rand_bytes[2:], "big") & 0x3FFFFFFFFFFFFFFF
    return UUID(int=value)


def _normalize_filename(raw_filename: str | None) -> str:
    if not raw_filename:
        msg = "A media filename is required"
        raise UnsupportedMediaFormatError(msg)
    basename = Path(raw_filename).name.strip()
    if not basename:
        msg = "A media filename is required"
        raise UnsupportedMediaFormatError(msg)
    extension = Path(basename).suffix.lower().lstrip(".")
    if extension not in SUPPORTED_MEDIA_EXTENSIONS:
        msg = f"Unsupported media format: .{extension}" if extension else "Unsupported media format"
        raise UnsupportedMediaFormatError(msg)
    return basename[:255]


async def _ensure_project_and_folder(
    session: AsyncSession,
    project_id: UUID,
    folder_id: UUID | None,
) -> None:
    if await session.get(Project, project_id) is None:
        raise ProjectNotFoundError
    if folder_id is not None:
        folder = await session.scalar(
            select(Folder).where(Folder.id == folder_id, Folder.project_id == project_id)
        )
        if folder is None:
            raise FolderNotFoundError


async def _write_upload_chunks(
    upload: UploadFile,
    target_path: Path,
    *,
    max_size_bytes: int,
) -> int:
    total_bytes = 0
    out_file = await asyncio.to_thread(target_path.open, "wb")
    try:
        while chunk := await upload.read(_UPLOAD_CHUNK_SIZE):
            total_bytes += len(chunk)
            if total_bytes > max_size_bytes:
                msg = f"File exceeds maximum allowed size of {max_size_bytes} bytes"
                raise FileTooLargeError(msg)
            await asyncio.to_thread(out_file.write, chunk)
    finally:
        await asyncio.to_thread(out_file.close)
    return total_bytes


async def _stream_upload_to_path(
    upload: UploadFile,
    target_path: Path,
    *,
    max_size_bytes: int,
) -> int:
    try:
        total_bytes = await _write_upload_chunks(
            upload,
            target_path,
            max_size_bytes=max_size_bytes,
        )
    except Exception:
        await asyncio.to_thread(target_path.unlink, missing_ok=True)
        raise

    if total_bytes == 0:
        await asyncio.to_thread(target_path.unlink, missing_ok=True)
        msg = "Uploaded file is empty"
        raise InvalidMediaError(msg)
    return total_bytes


async def create_file(
    session: AsyncSession,
    *,
    project_id: UUID,
    folder_id: UUID | None,
    upload: UploadFile,
    language: FileLanguage,
    model_name: TranscriptionModel,
    storage_dir: Path,
    max_upload_size_bytes: int,
    media_probe: MediaProbe,
    model_inspector: ModelCacheInspector,
) -> File:
    """Validate, probe, store on disk, and persist a new queued File."""
    await _ensure_project_and_folder(session, project_id, folder_id)
    filename = _normalize_filename(upload.filename)

    if language is FileLanguage.YUE and model_name not in YUE_SUPPORTED_MODELS:
        msg = (
            "Cantonese (yue) is only supported with transcription models "
            "'large-v3' and 'large-v3-turbo'"
        )
        raise IncompatibleLanguageModelError(msg)

    if not await asyncio.to_thread(media_probe.is_ffmpeg_available):
        msg = "ffmpeg is required to process media uploads"
        raise FfmpegUnavailableError(msg)

    available_models = await asyncio.to_thread(model_inspector.available_models)
    if not available_models.get(model_name, False):
        msg = f"Transcription model '{model_name.value}' is not available locally"
        raise ModelUnavailableError(msg)

    await asyncio.to_thread(storage_dir.mkdir, parents=True, exist_ok=True)
    file_id = generate_uuidv7()
    storage_key = str(file_id)
    target_path = storage_dir / storage_key

    size_bytes = await _stream_upload_to_path(
        upload,
        target_path,
        max_size_bytes=max_upload_size_bytes,
    )

    try:
        duration_seconds = await asyncio.to_thread(media_probe.probe_duration, target_path)
        file_record = File(
            id=file_id,
            project_id=project_id,
            folder_id=folder_id,
            name=filename,
            original_filename=filename,
            mime_type=(upload.content_type or "application/octet-stream")[:255],
            size_bytes=size_bytes,
            duration_seconds=duration_seconds,
            language=language.value,
            model_name=model_name.value,
            status=FileStatus.QUEUED.value,
            progress_percent=0,
            storage_key=storage_key,
        )
        session.add(file_record)
        await session.flush()
        await session.refresh(file_record)
    except Exception:
        await asyncio.to_thread(target_path.unlink, missing_ok=True)
        raise

    return file_record


def _escape_like_pattern(value: str) -> str:
    return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


async def list_files(
    session: AsyncSession,
    project_id: UUID,
    *,
    folder_id: UUID | None = None,
    q: str | None = None,
) -> list[File]:
    """List Files in a Project root or Folder, or search across the subtree when q is set."""
    await _ensure_project_and_folder(session, project_id, folder_id)

    search_term = q.strip() if q is not None else ""
    statement = select(File).where(File.project_id == project_id)
    if search_term:
        pattern = f"%{_escape_like_pattern(search_term)}%"
        statement = statement.where(File.name.ilike(pattern, escape="\\"))
        if folder_id is not None:
            subtree = (
                select(Folder.id)
                .where(Folder.id == folder_id, Folder.project_id == project_id)
                .cte(name="folder_subtree", recursive=True)
            )
            subtree = subtree.union_all(
                select(Folder.id)
                .join(subtree, Folder.parent_id == subtree.c.id)
                .where(Folder.project_id == project_id)
            )
            statement = statement.where(File.folder_id.in_(select(subtree.c.id)))
    elif folder_id is None:
        statement = statement.where(File.folder_id.is_(None))
    else:
        statement = statement.where(File.folder_id == folder_id)

    statement = statement.order_by(File.created_at.desc(), File.id.desc())
    return list(await session.scalars(statement))


async def get_file(
    session: AsyncSession,
    *,
    project_id: UUID,
    file_id: UUID,
) -> File:
    """Return a single File belonging to a Project, or raise NotFoundError."""
    if await session.get(Project, project_id) is None:
        raise ProjectNotFoundError

    file_record = await session.scalar(
        select(File).where(File.id == file_id, File.project_id == project_id)
    )
    if file_record is None:
        raise FileNotFoundError
    return file_record


async def get_file_with_segments(
    session: AsyncSession,
    *,
    project_id: UUID,
    file_id: UUID,
) -> tuple[File, list[Segment]]:
    """Return a File and its ordered Segments (empty when not yet completed)."""
    file_record = await get_file(session, project_id=project_id, file_id=file_id)
    if file_record.status != FileStatus.COMPLETED.value:
        return file_record, []

    segments = list(
        await session.scalars(
            select(Segment)
            .where(Segment.file_id == file_record.id)
            .order_by(Segment.position.asc())
        )
    )
    return file_record, segments


async def get_completed_file_with_segments(
    session: AsyncSession,
    *,
    project_id: UUID,
    file_id: UUID,
) -> tuple[File, list[Segment]]:
    """Return a completed File and its ordered Segments, or raise FileNotCompletedError."""
    file_record, segments = await get_file_with_segments(
        session, project_id=project_id, file_id=file_id
    )
    if file_record.status != FileStatus.COMPLETED.value:
        msg = "Only completed files can be exported"
        raise FileNotCompletedError(msg)
    return file_record, segments


async def update_segment(
    session: AsyncSession,
    *,
    project_id: UUID,
    file_id: UUID,
    segment_id: UUID,
    text: str,
) -> Segment:
    """Update a Segment's text, mark it edited, and return the refreshed row."""
    file_record = await get_file(session, project_id=project_id, file_id=file_id)
    segment = await session.scalar(
        select(Segment).where(Segment.id == segment_id, Segment.file_id == file_record.id)
    )
    if segment is None:
        raise SegmentNotFoundError

    segment.text = text
    segment.is_edited = True
    await session.flush()
    await session.refresh(segment)
    return segment


async def delete_file(
    session: AsyncSession,
    *,
    project_id: UUID,
    file_id: UUID,
) -> DeletedFileRef:
    """Delete a File row (cascading Segments) and return its disk cleanup reference."""
    file_record = await get_file(session, project_id=project_id, file_id=file_id)
    ref = DeletedFileRef(id=file_record.id, storage_key=file_record.storage_key)
    await session.delete(file_record)
    await session.flush()
    return ref


def cleanup_deleted_files(
    storage_dir: Path,
    deleted_files: Iterable[DeletedFileRef],
    *,
    worker: object | None = None,
) -> None:
    """Cancel any in-flight worker jobs and remove stored media files from disk."""
    cancel = getattr(worker, "cancel", None)
    for ref in deleted_files:
        if callable(cancel):
            cancel(ref.id)
        target_path = storage_dir / ref.storage_key
        try:
            target_path.unlink(missing_ok=True)
        except OSError:
            logger.warning("Failed to remove media file %s from disk", target_path, exc_info=True)


def schedule_deleted_files_cleanup(
    session: AsyncSession,
    storage_dir: Path,
    deleted_files: Iterable[DeletedFileRef],
    *,
    worker: object | None = None,
) -> None:
    """Register a post-commit hook to cancel jobs and delete media files from disk."""
    refs = list(deleted_files)
    if not refs:
        return
    register_post_commit(
        session,
        lambda: cleanup_deleted_files(storage_dir, refs, worker=worker),
    )


async def retry_file(
    session: AsyncSession,
    *,
    project_id: UUID,
    file_id: UUID,
) -> File:
    """Reset a failed File to queued and remove any partial Segments."""
    if await session.get(Project, project_id) is None:
        raise ProjectNotFoundError

    file_record = await session.scalar(
        select(File).where(File.id == file_id, File.project_id == project_id)
    )
    if file_record is None:
        raise FileNotFoundError

    if file_record.status != FileStatus.FAILED.value:
        msg = f"Only failed files can be retried (current status: {file_record.status})"
        raise FileNotFailedError(msg)

    await session.execute(delete(Segment).where(Segment.file_id == file_id))
    file_record.status = FileStatus.QUEUED.value
    file_record.progress_percent = 0
    file_record.error_message = None
    await session.flush()
    await session.refresh(file_record)
    return file_record


async def update_file(
    session: AsyncSession,
    *,
    project_id: UUID,
    file_id: UUID,
    name: str | None = None,
    folder_id: UUID | None = None,
    update_folder: bool = False,
) -> File:
    """Rename or move an existing File within a Project."""
    file_record = await get_file(session, project_id=project_id, file_id=file_id)

    if update_folder:
        if folder_id is not None:
            target_folder = await session.scalar(
                select(Folder).where(Folder.id == folder_id, Folder.project_id == project_id)
            )
            if target_folder is None:
                raise FolderNotFoundError
        file_record.folder_id = folder_id

    if name is not None:
        file_record.name = name

    await session.flush()
    await session.refresh(file_record)
    return file_record
