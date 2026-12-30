from datetime import datetime
from enum import StrEnum
from typing import Any, Self
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator

from infinitescribe.schemas.system import TranscriptionModel


class FileLanguage(StrEnum):
    """Supported faster-whisper transcription languages."""

    AF = "af"
    AM = "am"
    AR = "ar"
    AS = "as"
    AZ = "az"
    BA = "ba"
    BE = "be"
    BG = "bg"
    BN = "bn"
    BO = "bo"
    BR = "br"
    BS = "bs"
    CA = "ca"
    CS = "cs"
    CY = "cy"
    DA = "da"
    DE = "de"
    EL = "el"
    EN = "en"
    ES = "es"
    ET = "et"
    EU = "eu"
    FA = "fa"
    FI = "fi"
    FO = "fo"
    FR = "fr"
    GL = "gl"
    GU = "gu"
    HA = "ha"
    HAW = "haw"
    HE = "he"
    HI = "hi"
    HR = "hr"
    HT = "ht"
    HU = "hu"
    HY = "hy"
    ID = "id"
    IS = "is"
    IT = "it"
    JA = "ja"
    JW = "jw"
    KA = "ka"
    KK = "kk"
    KM = "km"
    KN = "kn"
    KO = "ko"
    LA = "la"
    LB = "lb"
    LN = "ln"
    LO = "lo"
    LT = "lt"
    LV = "lv"
    MG = "mg"
    MI = "mi"
    MK = "mk"
    ML = "ml"
    MN = "mn"
    MR = "mr"
    MS = "ms"
    MT = "mt"
    MY = "my"
    NE = "ne"
    NL = "nl"
    NN = "nn"
    NO = "no"
    OC = "oc"
    PA = "pa"
    PL = "pl"
    PS = "ps"
    PT = "pt"
    RO = "ro"
    RU = "ru"
    SA = "sa"
    SD = "sd"
    SI = "si"
    SK = "sk"
    SL = "sl"
    SN = "sn"
    SO = "so"
    SQ = "sq"
    SR = "sr"
    SU = "su"
    SV = "sv"
    SW = "sw"
    TA = "ta"
    TE = "te"
    TG = "tg"
    TH = "th"
    TK = "tk"
    TL = "tl"
    TR = "tr"
    TT = "tt"
    UK = "uk"
    UR = "ur"
    UZ = "uz"
    VI = "vi"
    YI = "yi"
    YO = "yo"
    ZH = "zh"
    YUE = "yue"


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
    error_code: str | None = None
    error_params: dict[str, Any] | None = None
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
    error_code: str | None = None
    error_params: dict[str, Any] | None = None
