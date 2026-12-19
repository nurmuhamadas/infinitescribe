from datetime import datetime
from enum import StrEnum
from typing import Self
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator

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


class ExportFormat(StrEnum):
    """Supported Transcript export formats."""

    TXT = "txt"
    CSV = "csv"
    SRT = "srt"


class ExportTranscriptRequest(BaseModel):
    """Parameters for instant on-the-fly Transcript export and re-segmentation."""

    formats: list[ExportFormat] = Field(min_length=1)
    max_words: int = Field(default=8, ge=1)
    max_duration: float = Field(default=10.0, gt=0)
    max_chars: int = Field(default=80, ge=1)
    sentence_aware: bool = True

    @model_validator(mode="after")
    def _deduplicate_formats(self) -> Self:
        self.formats = list(dict.fromkeys(self.formats))
        return self


class FileUpdateRequest(BaseModel):
    """Payload to rename or move an existing File."""

    model_config = ConfigDict(str_strip_whitespace=True)

    name: str | None = Field(default=None, min_length=1, max_length=255)
    folder_id: UUID | None = None

    @model_validator(mode="after")
    def _validate_patch_fields(self) -> Self:
        if not self.model_fields_set:
            msg = "At least one field must be provided"
            raise ValueError(msg)
        if "name" in self.model_fields_set and self.name is None:
            msg = "File name cannot be null"
            raise ValueError(msg)
        return self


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


class SegmentUpdateRequest(BaseModel):
    """Payload to update a Segment's text."""

    model_config = ConfigDict(str_strip_whitespace=True)

    text: str = Field(min_length=1)


class SegmentResponse(BaseModel):
    """A timestamped Segment within a File's Transcript."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    position: int
    start_seconds: float
    end_seconds: float
    text: str
    is_edited: bool
    created_at: datetime
    updated_at: datetime


class FileDetailResponse(FileResponse):
    """A File with its ordered Transcript Segments."""

    segments: list[SegmentResponse] = Field(default_factory=list)


class FileStatusEvent(BaseModel):
    """Server-Sent Event payload for a File status or progress update."""

    file_id: UUID
    project_id: UUID
    folder_id: UUID | None = None
    status: FileStatus
    progress_percent: int
    error_message: str | None = None
