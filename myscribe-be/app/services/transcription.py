from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path
from threading import Lock
from typing import Protocol

from app.schemas.file import FileLanguage
from app.schemas.system import TranscriptionModel


class TranscriptionCancelledError(Exception):
    """Raised when an in-flight transcription job is cancelled."""


@dataclass(frozen=True, slots=True)
class TranscribedWord:
    """Word-level timestamp produced by a TranscriptionRunner."""

    word: str
    start: float
    end: float

    def to_dict(self) -> dict[str, object]:
        """Serialize to the JSONB shape stored on Segment.words."""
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

    def __init__(
        self,
        *,
        cache_dir: Path | None = None,
        device: str = "auto",
        compute_type: str = "default",
    ) -> None:
        self._cache_dir = cache_dir
        self._device = device
        self._compute_type = compute_type
        self._models: dict[TranscriptionModel, object] = {}
        self._lock = Lock()

    def _resolve_model_source(self, model_name: TranscriptionModel) -> str:
        if self._cache_dir is not None:
            for candidate in (
                self._cache_dir / model_name.value,
                self._cache_dir / f"faster-whisper-{model_name.value}",
            ):
                if (candidate / "model.bin").is_file():
                    return str(candidate)
        return model_name.value

    def _get_model(self, model_name: TranscriptionModel) -> object:
        with self._lock:
            cached = self._models.get(model_name)
            if cached is not None:
                return cached

            from faster_whisper import WhisperModel  # type: ignore[import-untyped]

            model_source = self._resolve_model_source(model_name)
            download_root = str(self._cache_dir) if self._cache_dir is not None else None
            model = WhisperModel(
                model_source,
                device=self._device,
                compute_type=self._compute_type,
                download_root=download_root,
                local_files_only=True,
            )
            self._models[model_name] = model
            return model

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

        model = self._get_model(model_name)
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
