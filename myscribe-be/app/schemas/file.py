from datetime import datetime
from enum import StrEnum
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.system import TranscriptionModel


class FileLanguage(StrEnum):
    """Supported transcription languages."""

    EN = "en"
    ID = "id"


class FileStatus(StrEnum):
    """Lifecycle states of an uploaded File."""

    QUEUED = "queued"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"


class FileUpdateRequest(BaseModel):
    """Payload to rename an existing File's display name."""

    model_config = ConfigDict(str_strip_whitespace=True)

    name: str = Field(min_length=1, max_length=255)


class FileResponse(BaseModel):
    """A File as returned by the API."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    project_id: UUID
    folder_id: UUID | None
    name: str
    original_filename: str
    mime_type: str
    size_bytes: int
    duration_seconds: float
    language: FileLanguage
    model_name: TranscriptionModel
    status: FileStatus
    progress_percent: int
    error_message: str | None
    created_at: datetime
    updated_at: datetime


class FileStatusEvent(BaseModel):
    """Server-Sent Event payload for a File status or progress update."""

    file_id: UUID
    project_id: UUID
    folder_id: UUID | None = None
    status: FileStatus
    progress_percent: int
    error_message: str | None = None
