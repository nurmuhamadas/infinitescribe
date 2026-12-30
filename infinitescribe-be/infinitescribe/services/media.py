import ctypes
import math
import os
import shutil
import sys
from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Protocol

import av

from infinitescribe.schemas.system import (
    ComputeDevice,
    TranscriptionModel,
    model_hf_cache_dir_name,
)


class InvalidMediaError(ValueError):
    """Raised when an uploaded file is not valid audio/video media."""

    def __init__(self, message: str = "", *, error_code: str = "INVALID_MEDIA_FILE") -> None:
        super().__init__(message)
        self.error_code = error_code


class MediaProbe(Protocol):
    """Boundary seam for probing media duration."""

    def probe_duration(self, path: Path) -> float:
        """Return the media duration in seconds, or raise InvalidMediaError."""
        ...


class ModelCacheInspector(Protocol):
    """Boundary seam for discovering locally cached Transcription Models."""

    @property
    def cache_dir(self) -> Path:
        """Return the resolved directory inspected for local Transcription Models."""
        ...

    def available_models(self) -> dict[TranscriptionModel, bool]:
        """Return availability for every supported Transcription Model."""
        ...


_INVALID_MEDIA_MESSAGE = "Uploaded file is not a valid audio or video recording"


class PyAvMediaProbe:
    """MediaProbe implementation backed by bundled PyAV."""

    def probe_duration(self, path: Path) -> float:
        try:
            with av.open(str(path)) as container:
                has_media_streams = bool(container.streams.audio or container.streams.video)
                duration: float | None = None
                if has_media_streams:
                    if container.duration is not None and container.duration > 0:
                        duration = float(container.duration) / av.time_base
                    else:
                        for stream in (*container.streams.audio, *container.streams.video):
                            if stream.duration is not None and stream.time_base is not None:
                                candidate = float(stream.duration * stream.time_base)
                                if duration is None or candidate > duration:
                                    duration = candidate
        except (av.FFmpegError, OSError, ValueError) as exc:
            raise InvalidMediaError(
                _INVALID_MEDIA_MESSAGE, error_code="INVALID_MEDIA_FILE"
            ) from exc

        if not has_media_streams:
            raise InvalidMediaError(_INVALID_MEDIA_MESSAGE, error_code="INVALID_MEDIA_FILE")

        if duration is None:
            msg = "Could not determine media duration"
            raise InvalidMediaError(msg, error_code="MEDIA_DURATION_UNKNOWN")

        if not math.isfinite(duration) or duration <= 0:
            msg = "Media duration must be positive"
            raise InvalidMediaError(msg, error_code="MEDIA_DURATION_INVALID")
        return duration


def _resolve_hf_cache_dir(configured_dir: Path | None) -> Path:
    if configured_dir is not None:
        return configured_dir
    if hub_cache := os.environ.get("HF_HUB_CACHE"):
        return Path(hub_cache)
    if hf_home := os.environ.get("HF_HOME"):
        return Path(hf_home) / "hub"
    return Path.home() / ".cache" / "huggingface" / "hub"


def _is_model_cached(cache_dir: Path, model: TranscriptionModel) -> bool:
    if not cache_dir.is_dir():
        return False

    direct_candidates = (
        cache_dir / model.value / "model.bin",
        cache_dir / f"faster-whisper-{model.value}" / "model.bin",
    )
    if any(candidate.is_file() for candidate in direct_candidates):
        return True

    hf_snapshots = cache_dir / model_hf_cache_dir_name(model) / "snapshots"
    if not hf_snapshots.is_dir():
        return False

    return any(
        snapshot.is_dir() and (snapshot / "model.bin").is_file()
        for snapshot in hf_snapshots.iterdir()
    )


class LocalModelCacheInspector:
    """Inspects local model cache directories without triggering network downloads."""

    def __init__(self, cache_dir: Path | None = None) -> None:
        self._cache_dir = _resolve_hf_cache_dir(cache_dir)

    @property
    def cache_dir(self) -> Path:
        return self._cache_dir

    def available_models(self) -> dict[TranscriptionModel, bool]:
        return {model: _is_model_cached(self._cache_dir, model) for model in TranscriptionModel}


@dataclass(frozen=True, slots=True)
class ComputeDeviceStatus:
    """Detected Processing Unit capability and optional diagnostic warning."""

    device: ComputeDevice
    cuda_device_count: int
    warning: str | None = None
    warning_code: str | None = None
    warning_params: dict[str, Any] | None = None


class ComputeDeviceProbe(Protocol):
    """Boundary seam for probing CUDA / CPU compute availability."""

    def probe(self) -> ComputeDeviceStatus:
        """Inspect the active Processing Unit and return its status."""
        ...


_CUDA_OOM_FALLBACK_WARNING = (
    "Transcription previously fell back from CUDA to CPU due to a CUDA "
    "out-of-memory error. Choose a smaller Transcription Model or free GPU memory."
)

_NVIDIA_SMI_WITHOUT_CUDA_WARNING = (
    "NVIDIA GPU detected via nvidia-smi, but CTranslate2 reports 0 CUDA devices. "
    "Ensure NVIDIA drivers and CUDA 12 (cuBLAS 12) runtime libraries are installed."
)

_WINDOWS_CUDA_LIBRARIES = ("cublas64_12.dll",)
_LINUX_CUDA_LIBRARIES = ("libcublas.so.12",)


def _required_cuda_libraries() -> tuple[str, ...]:
    if sys.platform == "win32":
        return _WINDOWS_CUDA_LIBRARIES
    if sys.platform.startswith("linux"):
        return _LINUX_CUDA_LIBRARIES
    return ()


class CTranslate2ComputeDeviceProbe:
    """ComputeDeviceProbe backed by CTranslate2 and nvidia-smi detection."""

    def __init__(
        self,
        *,
        cuda_oom_fallback: Callable[[], bool] | None = None,
        cuda_runtime_fallback: Callable[[], str | None] | None = None,
        library_loader: Callable[[str], object] | None = None,
    ) -> None:
        self._cuda_oom_fallback = cuda_oom_fallback
        self._cuda_runtime_fallback = cuda_runtime_fallback
        self._library_loader = library_loader

    def probe(self) -> ComputeDeviceStatus:
        oom_occurred = bool(self._cuda_oom_fallback()) if self._cuda_oom_fallback else False
        runtime_fallback_error = (
            self._cuda_runtime_fallback() if self._cuda_runtime_fallback else None
        )

        try:
            import ctranslate2  # type: ignore[import-untyped]

            cuda_count = int(ctranslate2.get_cuda_device_count())
        except Exception as exc:
            return ComputeDeviceStatus(
                device=ComputeDevice.CPU,
                cuda_device_count=0,
                warning=f"Failed to probe CUDA availability: {exc}",
                warning_code="CUDA_PROBE_FAILED",
                warning_params={"error": str(exc)},
            )

        if oom_occurred:
            return ComputeDeviceStatus(
                device=ComputeDevice.CPU,
                cuda_device_count=max(cuda_count, 0),
                warning=_CUDA_OOM_FALLBACK_WARNING,
                warning_code="CUDA_OOM_FALLBACK",
            )

        if cuda_count > 0:
            loader = self._library_loader or ctypes.CDLL
            for lib_name in _required_cuda_libraries():
                try:
                    loader(lib_name)
                except OSError:
                    return ComputeDeviceStatus(
                        device=ComputeDevice.CPU,
                        cuda_device_count=cuda_count,
                        warning=(
                            f"NVIDIA GPU detected, but required CUDA 12 library "
                            f"'{lib_name}' could not be loaded. Transcription will run on CPU "
                            "until CUDA 12 (cuBLAS 12) runtime libraries are installed."
                        ),
                        warning_code="CUDA_MISSING_LIBRARY",
                        warning_params={"library": lib_name},
                    )
            if runtime_fallback_error:
                return ComputeDeviceStatus(
                    device=ComputeDevice.CPU,
                    cuda_device_count=cuda_count,
                    warning=(
                        f"Transcription fell back from CUDA to CPU due to a CUDA/cuDNN runtime "
                        f"error ({runtime_fallback_error}). Transcription will run on CPU until "
                        "CUDA 12 is properly configured and the server is restarted."
                    ),
                    warning_code="CUDA_RUNTIME_FALLBACK",
                    warning_params={"error": runtime_fallback_error},
                )
            return ComputeDeviceStatus(
                device=ComputeDevice.CUDA,
                cuda_device_count=cuda_count,
                warning=None,
            )

        if shutil.which("nvidia-smi") is not None:
            return ComputeDeviceStatus(
                device=ComputeDevice.CPU,
                cuda_device_count=0,
                warning=_NVIDIA_SMI_WITHOUT_CUDA_WARNING,
                warning_code="CUDA_NVIDIA_SMI_NO_DEVICES",
            )

        return ComputeDeviceStatus(
            device=ComputeDevice.CPU,
            cuda_device_count=0,
            warning=None,
        )
