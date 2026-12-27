import logging
from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path
from threading import Lock
from typing import Protocol

from infinitescribe.models.segment import WordTimestamp
from infinitescribe.schemas.file import FileLanguage
from infinitescribe.schemas.system import TranscriptionModel

logger = logging.getLogger(__name__)


_CUDA_RUNTIME_ERROR_MARKERS = ("cuda", "cublas", "cudnn", "nvrtc")


def _is_cuda_oom_error(exc: Exception) -> bool:
    message = str(exc).lower()
    return "cuda" in message and "out of memory" in message


def _is_cuda_runtime_error(exc: Exception, *, audio_path: Path | None = None) -> bool:
    message = str(exc).lower()
    if audio_path is not None:
        message = message.replace(str(audio_path).lower(), "").replace(audio_path.name.lower(), "")
    return any(marker in message for marker in _CUDA_RUNTIME_ERROR_MARKERS)


class TranscriptionCancelledError(Exception):
    """Raised when an in-flight transcription job is cancelled."""


@dataclass(frozen=True, slots=True)
class TranscribedWord:
    """Word-level timestamp produced by a TranscriptionRunner."""

    word: str
    start: float
    end: float

    def to_dict(self) -> WordTimestamp:
        """Serialize to the JSON shape stored on Segment.words."""
        return {
            "word": self.word,
            "start": self.start,
            "end": self.end,
        }


@dataclass(frozen=True, slots=True)
class TranscribedSegment:
    """A single transcribed segment with word-level timestamps."""

    position: int
    start_seconds: float
    end_seconds: float
    text: str
    words: list[TranscribedWord]


class TranscriptionRunner(Protocol):
    """Boundary seam for running speech-to-text off the async event loop."""

    def transcribe(
        self,
        audio_path: Path,
        *,
        language: FileLanguage,
        model_name: TranscriptionModel,
        on_segment: Callable[[TranscribedSegment], None] | None = None,
        is_cancelled: Callable[[], bool] | None = None,
    ) -> list[TranscribedSegment]:
        """Transcribe ``audio_path`` synchronously and return ordered segments."""
        ...


class FasterWhisperTranscriptionRunner:
    """TranscriptionRunner backed by faster-whisper with word-level timestamps."""

    def __init__(self, *, cache_dir: Path | None = None) -> None:
        self._cache_dir = cache_dir
        self._models: dict[TranscriptionModel, object] = {}
        self._lock = Lock()
        self._cuda_oom_fallback = False
        self._cuda_runtime_fallback_error: str | None = None
        self._force_cpu = False

    @property
    def cuda_oom_fallback_occurred(self) -> bool:
        """Whether this runner has fallen back from CUDA to CPU due to CUDA OOM."""
        with self._lock:
            return self._cuda_oom_fallback

    @property
    def cuda_runtime_fallback_error(self) -> str | None:
        """Last non-OOM CUDA/cuDNN runtime error that forced CPU fallback, if any."""
        with self._lock:
            return self._cuda_runtime_fallback_error

    def _record_cuda_fallback_locked(self, exc: Exception) -> None:
        """Switch the runner to CPU (int8) for the rest of the session and evict CUDA models."""
        self._force_cpu = True
        self._models.clear()
        if _is_cuda_oom_error(exc):
            self._cuda_oom_fallback = True
        elif self._cuda_runtime_fallback_error is None:
            self._cuda_runtime_fallback_error = str(exc)

    def _resolve_model_source(self, model_name: TranscriptionModel) -> str:
        if self._cache_dir is not None:
            for candidate in (
                self._cache_dir / model_name.value,
                self._cache_dir / f"faster-whisper-{model_name.value}",
            ):
                if (candidate / "model.bin").is_file():
                    return str(candidate)
        return model_name.value

    def _create_whisper_model(
        self,
        model_name: TranscriptionModel,
        *,
        device: str,
        compute_type: str,
    ) -> object:
        from faster_whisper import WhisperModel  # type: ignore[import-untyped]

        model_source = self._resolve_model_source(model_name)
        download_root = str(self._cache_dir) if self._cache_dir is not None else None
        return WhisperModel(
            model_source,
            device=device,
            compute_type=compute_type,
            download_root=download_root,
            local_files_only=True,
        )

    def _get_model(
        self,
        model_name: TranscriptionModel,
        *,
        force_cpu: bool = False,
    ) -> tuple[object, bool]:
        with self._lock:
            use_cpu = force_cpu or self._force_cpu
            if not force_cpu:
                cached = self._models.get(model_name)
                if cached is not None:
                    return cached, use_cpu

            if use_cpu:
                model = self._create_whisper_model(
                    model_name,
                    device="cpu",
                    compute_type="int8",
                )
            else:
                try:
                    model = self._create_whisper_model(
                        model_name,
                        device="auto",
                        compute_type="default",
                    )
                except (RuntimeError, OSError) as exc:
                    if not _is_cuda_runtime_error(exc):
                        raise
                    self._record_cuda_fallback_locked(exc)
                    use_cpu = True
                    logger.warning(
                        "CUDA/cuDNN error loading model %s (%s); falling back to CPU (int8)",
                        model_name.value,
                        exc,
                    )
                    model = self._create_whisper_model(
                        model_name,
                        device="cpu",
                        compute_type="int8",
                    )

            self._models[model_name] = model
            return model, use_cpu

    def _run_model(
        self,
        model: object,
        audio_path: Path,
        *,
        language: FileLanguage,
        on_segment: Callable[[TranscribedSegment], None] | None,
        is_cancelled: Callable[[], bool] | None,
    ) -> list[TranscribedSegment]:
        segments_iter, _info = model.transcribe(  # type: ignore[attr-defined]
            str(audio_path),
            language=language.value,
            word_timestamps=True,
        )

        results: list[TranscribedSegment] = []
        for position, raw_segment in enumerate(segments_iter):
            if is_cancelled is not None and is_cancelled():
                raise TranscriptionCancelledError

            words = [
                TranscribedWord(
                    word=str(word.word),
                    start=float(word.start),
                    end=float(word.end),
                )
                for word in (raw_segment.words or ())
            ]
            segment = TranscribedSegment(
                position=position,
                start_seconds=float(raw_segment.start),
                end_seconds=float(raw_segment.end),
                text=str(raw_segment.text).strip(),
                words=words,
            )
            results.append(segment)
            if on_segment is not None:
                on_segment(segment)

        if is_cancelled is not None and is_cancelled():
            raise TranscriptionCancelledError

        return results

    def transcribe(
        self,
        audio_path: Path,
        *,
        language: FileLanguage,
        model_name: TranscriptionModel,
        on_segment: Callable[[TranscribedSegment], None] | None = None,
        is_cancelled: Callable[[], bool] | None = None,
    ) -> list[TranscribedSegment]:
        if is_cancelled is not None and is_cancelled():
            raise TranscriptionCancelledError

        model, running_on_cpu = self._get_model(model_name)
        try:
            return self._run_model(
                model,
                audio_path,
                language=language,
                on_segment=on_segment,
                is_cancelled=is_cancelled,
            )
        except (RuntimeError, OSError) as exc:
            if running_on_cpu or not _is_cuda_runtime_error(exc, audio_path=audio_path):
                raise
            with self._lock:
                self._record_cuda_fallback_locked(exc)
            logger.warning(
                "CUDA/cuDNN error transcribing %s with model %s (%s); retrying on CPU (int8)",
                audio_path.name,
                model_name.value,
                exc,
            )
            cpu_model, _ = self._get_model(model_name, force_cpu=True)
            return self._run_model(
                cpu_model,
                audio_path,
                language=language,
                on_segment=on_segment,
                is_cancelled=is_cancelled,
            )
