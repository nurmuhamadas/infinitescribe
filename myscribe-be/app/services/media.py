import math
import os
import shutil
import subprocess
from pathlib import Path
from typing import Protocol

from app.schemas.system import TranscriptionModel


class InvalidMediaError(ValueError):
    """Raised when an uploaded file is not valid audio/video media."""


class MediaProbe(Protocol):
    """Boundary seam for checking ffmpeg availability and probing media duration."""

    def is_ffmpeg_available(self) -> bool:
        """Return whether ffmpeg and ffprobe are available on the host."""
        ...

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


class FfprobeMediaProbe:
    """MediaProbe implementation backed by the local ffmpeg/ffprobe binaries."""

    def is_ffmpeg_available(self) -> bool:
        return shutil.which("ffmpeg") is not None and shutil.which("ffprobe") is not None

    def probe_duration(self, path: Path) -> float:
        ffprobe_bin = shutil.which("ffprobe")
        if ffprobe_bin is None:
            msg = "ffprobe is not available"
            raise InvalidMediaError(msg)

        result = subprocess.run(  # noqa: S603 - fixed binary and argument list, no shell
            [
                ffprobe_bin,
                "-v",
                "error",
                "-show_entries",
                "format=duration",
                "-of",
                "default=noprint_wrappers=1:nokey=1",
                str(path),
            ],
            capture_output=True,
            text=True,
            check=False,
        )
        if result.returncode != 0:
            msg = "Uploaded file is not a valid audio or video recording"
            raise InvalidMediaError(msg)

        raw_duration = result.stdout.strip()
        try:
            duration = float(raw_duration)
        except ValueError as exc:
            msg = "Could not determine media duration"
            raise InvalidMediaError(msg) from exc

        if not math.isfinite(duration) or duration <= 0:
            msg = "Media duration must be positive"
            raise InvalidMediaError(msg)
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

    hf_snapshots = cache_dir / f"models--Systran--faster-whisper-{model.value}" / "snapshots"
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
