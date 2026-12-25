"""On-the-fly Transcript re-segmentation and export formatting (TXT, CSV, SRT, .zip)."""

from __future__ import annotations

import csv
import io
import zipfile
from collections.abc import Sequence
from dataclasses import dataclass
from pathlib import Path
from typing import Protocol

from infinitescribe.models.segment import WordTimestamp
from infinitescribe.schemas.file import ExportFormat

_SENTENCE_END_PUNCTUATION = frozenset({".", "!", "?"})
_TRAILING_CLOSERS = frozenset({'"', "'", ")", "]", "\u201d", "\u2019"})

_FORMAT_MEDIA_TYPES: dict[ExportFormat, str] = {
    ExportFormat.TXT: "text/plain; charset=utf-8",
    ExportFormat.CSV: "text/csv; charset=utf-8",
    ExportFormat.SRT: "application/x-subrip; charset=utf-8",
}


class ExportableSegment(Protocol):
    """Minimal Segment shape needed for Transcript export."""

    @property
    def text(self) -> str: ...

    @property
    def start_seconds(self) -> float: ...

    @property
    def end_seconds(self) -> float: ...

    @property
    def is_edited(self) -> bool: ...

    @property
    def words(self) -> list[WordTimestamp]: ...


@dataclass(frozen=True, slots=True)
class ExportWord:
    """A normalized word token with start and end timestamps in seconds."""

    text: str
    start_seconds: float
    end_seconds: float


@dataclass(frozen=True, slots=True)
class ExportSegment:
    """A re-segmented Transcript passage ready to render as TXT, CSV, or SRT."""

    start_seconds: float
    end_seconds: float
    text: str


@dataclass(frozen=True, slots=True)
class ExportPayload:
    """Rendered export bytes with download filename and HTTP media type."""

    filename: str
    media_type: str
    content: bytes


def _format_timestamp(seconds: float, *, decimal_separator: str) -> str:
    total_ms = round(max(0.0, seconds) * 1000)
    hours, rem = divmod(total_ms, 3_600_000)
    minutes, rem = divmod(rem, 60_000)
    secs, millis = divmod(rem, 1_000)
    return f"{hours:02d}:{minutes:02d}:{secs:02d}{decimal_separator}{millis:03d}"


def format_srt_timestamp(seconds: float) -> str:
    """Format seconds as an SRT timestamp (`HH:MM:SS,mmm`)."""
    return _format_timestamp(seconds, decimal_separator=",")


def format_csv_timestamp(seconds: float) -> str:
    """Format seconds as a CSV timestamp (`HH:MM:SS.mmm`)."""
    return _format_timestamp(seconds, decimal_separator=".")


def _ends_sentence(word: str) -> bool:
    stripped = word.rstrip()
    while stripped and stripped[-1] in _TRAILING_CLOSERS:
        stripped = stripped[:-1]
    return bool(stripped) and stripped[-1] in _SENTENCE_END_PUNCTUATION


def _interpolate_words(text: str, start_seconds: float, end_seconds: float) -> list[ExportWord]:
    tokens = text.split()
    if not tokens:
        return []

    safe_start = max(0.0, start_seconds)
    safe_end = max(safe_start, end_seconds)
    duration = safe_end - safe_start

    weights = [max(1, len(token)) for token in tokens]
    total_weight = sum(weights)

    result: list[ExportWord] = []
    cumulative = 0
    for idx, (token, weight) in enumerate(zip(tokens, weights, strict=True)):
        word_start = safe_start + duration * (cumulative / total_weight)
        cumulative += weight
        word_end = (
            safe_end
            if idx == len(tokens) - 1
            else safe_start + duration * (cumulative / total_weight)
        )
        result.append(ExportWord(text=token, start_seconds=word_start, end_seconds=word_end))
    return result


def _extract_words(segment: ExportableSegment) -> list[ExportWord]:
    if not segment.is_edited and segment.words:
        normalized: list[ExportWord] = []
        for entry in segment.words:
            token = entry["word"].strip()
            if not token:
                continue
            start = max(0.0, float(entry["start"]))
            end = max(start, float(entry["end"]))
            normalized.append(ExportWord(text=token, start_seconds=start, end_seconds=end))
        if normalized:
            return normalized
    return _interpolate_words(segment.text, segment.start_seconds, segment.end_seconds)


def resegment_transcript(
    segments: Sequence[ExportableSegment],
    *,
    max_words: int = 8,
    max_duration: float = 10.0,
    max_chars: int = 80,
    sentence_aware: bool = True,
) -> list[ExportSegment]:
    """Re-segment stored Transcript Segments into export passages honoring limits."""
    words: list[ExportWord] = []
    for segment in segments:
        words.extend(_extract_words(segment))

    if not words:
        return []

    result: list[ExportSegment] = []
    current: list[ExportWord] = []
    current_char_len = 0

    for word in words:
        if not current:
            current = [word]
            current_char_len = len(word.text)
            continue

        prev_word = current[-1]
        next_word_count = len(current) + 1
        next_duration = word.end_seconds - current[0].start_seconds
        next_char_len = current_char_len + 1 + len(word.text)

        should_split = (
            (sentence_aware and _ends_sentence(prev_word.text))
            or next_word_count > max_words
            or next_duration > max_duration
            or next_char_len > max_chars
        )

        if should_split:
            result.append(
                ExportSegment(
                    start_seconds=current[0].start_seconds,
                    end_seconds=prev_word.end_seconds,
                    text=" ".join(w.text for w in current),
                )
            )
            current = [word]
            current_char_len = len(word.text)
        else:
            current.append(word)
            current_char_len = next_char_len

    result.append(
        ExportSegment(
            start_seconds=current[0].start_seconds,
            end_seconds=current[-1].end_seconds,
            text=" ".join(w.text for w in current),
        )
    )
    return result


def render_txt(segments: Sequence[ExportSegment]) -> str:
    """Render export segments as plain text, one segment per line."""
    if not segments:
        return ""
    return "\n".join(seg.text for seg in segments) + "\n"


def render_csv(segments: Sequence[ExportSegment]) -> str:
    """Render export segments as RFC 4180 CSV with `start,end,text` header."""
    buffer = io.StringIO()
    writer = csv.writer(buffer, lineterminator="\r\n")
    writer.writerow(["start", "end", "text"])
    for seg in segments:
        writer.writerow(
            [
                format_csv_timestamp(seg.start_seconds),
                format_csv_timestamp(seg.end_seconds),
                seg.text,
            ]
        )
    return buffer.getvalue()


def render_srt(segments: Sequence[ExportSegment]) -> str:
    """Render export segments as 1-indexed SRT subtitles."""
    if not segments:
        return ""
    blocks = [
        f"{index}\n"
        f"{format_srt_timestamp(seg.start_seconds)} --> {format_srt_timestamp(seg.end_seconds)}\n"
        f"{seg.text}"
        for index, seg in enumerate(segments, start=1)
    ]
    return "\n\n".join(blocks) + "\n"


def _render_format(fmt: ExportFormat, segments: Sequence[ExportSegment]) -> str:
    if fmt == ExportFormat.TXT:
        return render_txt(segments)
    if fmt == ExportFormat.CSV:
        return render_csv(segments)
    return render_srt(segments)


def _display_name_stem(file_name: str) -> str:
    sanitized = file_name.replace("\r", " ").replace("\n", " ").strip()
    stem = Path(sanitized).stem.strip()
    return stem or "transcript"


def build_export_payload(
    file_name: str,
    segments: Sequence[ExportableSegment],
    *,
    formats: Sequence[ExportFormat],
    max_words: int = 8,
    max_duration: float = 10.0,
    max_chars: int = 80,
    sentence_aware: bool = True,
) -> ExportPayload:
    """Build a single-file or `.zip` export payload from stored Transcript Segments."""
    unique_formats = list(dict.fromkeys(formats))
    resegmented = resegment_transcript(
        segments,
        max_words=max_words,
        max_duration=max_duration,
        max_chars=max_chars,
        sentence_aware=sentence_aware,
    )
    stem = _display_name_stem(file_name)

    if len(unique_formats) == 1:
        fmt = unique_formats[0]
        rendered = _render_format(fmt, resegmented).encode("utf-8")
        return ExportPayload(
            filename=f"{stem}.{fmt.value}",
            media_type=_FORMAT_MEDIA_TYPES[fmt],
            content=rendered,
        )

    zip_buffer = io.BytesIO()
    with zipfile.ZipFile(zip_buffer, mode="w", compression=zipfile.ZIP_DEFLATED) as archive:
        for fmt in unique_formats:
            encoded = _render_format(fmt, resegmented).encode("utf-8")
            archive.writestr(f"{stem}.{fmt.value}", encoded)
    return ExportPayload(
        filename=f"{stem}-transcript.zip",
        media_type="application/zip",
        content=zip_buffer.getvalue(),
    )
