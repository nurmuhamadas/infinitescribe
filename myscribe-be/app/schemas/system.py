from enum import StrEnum

from pydantic import BaseModel


class TranscriptionModel(StrEnum):
    """Supported multilingual faster-whisper Transcription Models."""

    TINY = "tiny"
    BASE = "base"
    SMALL = "small"
    MEDIUM = "medium"
    LARGE_V3 = "large-v3"
    LARGE_V3_TURBO = "large-v3-turbo"


class ModelCapability(BaseModel):
    """Availability status of a single Transcription Model."""

    name: TranscriptionModel
    available: bool


class ComputeDevice(StrEnum):
    """Active compute device used for local speech-to-text transcription."""

    CUDA = "cuda"
    CPU = "cpu"


class SystemCapabilitiesResponse(BaseModel):
    """Local media and transcription readiness reported by the backend."""

    ffmpeg_available: bool
    whisper_cache_dir: str
    models: list[ModelCapability]
    compute_device: ComputeDevice
    cuda_device_count: int
    compute_warning: str | None = None
    storage_dir: str
    max_upload_size_bytes: int
