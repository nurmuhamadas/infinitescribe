from enum import StrEnum
from typing import Any

from pydantic import BaseModel


class TranscriptionModel(StrEnum):
    """Supported multilingual faster-whisper Transcription Models."""

    TINY = "tiny"
    BASE = "base"
    SMALL = "small"
    MEDIUM = "medium"
    LARGE_V3 = "large-v3"
    LARGE_V3_TURBO = "large-v3-turbo"


MODEL_ESTIMATED_SIZES_BYTES: dict[TranscriptionModel, int] = {
    TranscriptionModel.TINY: 78_643_200,
    TranscriptionModel.BASE: 147_849_216,
    TranscriptionModel.SMALL: 483_617_280,
    TranscriptionModel.MEDIUM: 1_528_008_704,
    TranscriptionModel.LARGE_V3: 3_087_400_960,
    TranscriptionModel.LARGE_V3_TURBO: 1_618_821_120,
}

MODEL_REPO_IDS: dict[TranscriptionModel, str] = {
    TranscriptionModel.TINY: "Systran/faster-whisper-tiny",
    TranscriptionModel.BASE: "Systran/faster-whisper-base",
    TranscriptionModel.SMALL: "Systran/faster-whisper-small",
    TranscriptionModel.MEDIUM: "Systran/faster-whisper-medium",
    TranscriptionModel.LARGE_V3: "Systran/faster-whisper-large-v3",
    TranscriptionModel.LARGE_V3_TURBO: "mobiuslabsgmbh/faster-whisper-large-v3-turbo",
}


def model_hf_cache_dir_name(model: TranscriptionModel) -> str:
    """Return the Hugging Face Hub cache directory name for ``model``."""
    return f"models--{MODEL_REPO_IDS[model].replace('/', '--')}"


class ModelDownloadStatus(StrEnum):
    """Lifecycle status of a Transcription Model download."""

    IDLE = "idle"
    DOWNLOADING = "downloading"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    FAILED = "failed"


class ModelDownloadEvent(BaseModel):
    """Live state snapshot emitted for a Transcription Model download over SSE."""

    model: TranscriptionModel
    status: ModelDownloadStatus
    downloaded_bytes: int = 0
    total_bytes: int | None = None
    progress_percent: int = 0
    error_message: str | None = None
    error_code: str | None = None
    error_params: dict[str, Any] | None = None


class ModelCapability(BaseModel):
    """Availability and download status of a single Transcription Model."""

    name: TranscriptionModel
    available: bool
    estimated_size_bytes: int
    download_status: ModelDownloadStatus = ModelDownloadStatus.IDLE
    downloaded_bytes: int = 0
    total_bytes: int | None = None
    progress_percent: int = 0
    error_message: str | None = None
    error_code: str | None = None
    error_params: dict[str, Any] | None = None


class ComputeDevice(StrEnum):
    """Active compute device used for local speech-to-text transcription."""

    CUDA = "cuda"
    CPU = "cpu"


class SystemCapabilitiesResponse(BaseModel):
    """Local media and transcription readiness reported by the backend."""

    whisper_cache_dir: str
    models: list[ModelCapability]
    compute_device: ComputeDevice
    cuda_device_count: int
    compute_warning: str | None = None
    compute_warning_code: str | None = None
    compute_warning_params: dict[str, Any] | None = None
    storage_dir: str
    max_upload_size_bytes: int
