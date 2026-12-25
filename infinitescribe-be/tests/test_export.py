from __future__ import annotations

import csv
import io
import zipfile
from dataclasses import dataclass

from infinitescribe.models.segment import WordTimestamp
from infinitescribe.schemas.file import ExportFormat
from infinitescribe.services.export import (
    build_export_payload,
    format_csv_timestamp,
    format_srt_timestamp,
    render_csv,
    render_srt,
    render_txt,
    resegment_transcript,
)


@dataclass(slots=True)
class FakeSegment:
    text: str
    start_seconds: float
    end_seconds: float
    is_edited: bool
    words: list[WordTimestamp]


def test_format_timestamps_round_milliseconds_without_overflow() -> None:
    assert format_srt_timestamp(0.0) == "00:00:00,000"
    assert format_srt_timestamp(3661.234) == "01:01:01,234"
    assert format_srt_timestamp(1.9999) == "00:00:02,000"
    assert format_csv_timestamp(1.9999) == "00:00:02.000"
    assert format_srt_timestamp(-0.5) == "00:00:00,000"


def test_resegment_uses_stored_words_and_honors_max_words() -> None:
    segment = FakeSegment(
        text="One two three four five",
        start_seconds=0.0,
        end_seconds=5.0,
        is_edited=False,
        words=[
            {"word": " One", "start": 0.0, "end": 0.8},
            {"word": " two", "start": 0.9, "end": 1.7},
            {"word": " three", "start": 1.8, "end": 2.6},
            {"word": " four", "start": 2.7, "end": 3.5},
            {"word": " five", "start": 3.6, "end": 4.9},
        ],
    )

    result = resegment_transcript(
        [segment],
        max_words=2,
        max_duration=10.0,
        max_chars=80,
        sentence_aware=False,
    )

    assert [(c.start_seconds, c.end_seconds, c.text) for c in result] == [
        (0.0, 1.7, "One two"),
        (1.8, 3.5, "three four"),
        (3.6, 4.9, "five"),
    ]


def test_resegment_honors_max_duration_and_max_chars() -> None:
    segment = FakeSegment(
        text="alpha beta gamma delta",
        start_seconds=0.0,
        end_seconds=12.0,
        is_edited=False,
        words=[
            {"word": "alpha", "start": 0.0, "end": 2.0},
            {"word": "beta", "start": 2.0, "end": 6.0},
            {"word": "gamma", "start": 6.0, "end": 7.0},
            {"word": "delta", "start": 7.0, "end": 8.0},
        ],
    )

    result = resegment_transcript(
        [segment],
        max_words=8,
        max_duration=5.0,
        max_chars=9,
        sentence_aware=False,
    )

    assert [(c.start_seconds, c.end_seconds, c.text) for c in result] == [
        (0.0, 2.0, "alpha"),
        (2.0, 6.0, "beta"),
        (6.0, 7.0, "gamma"),
        (7.0, 8.0, "delta"),
    ]


def test_resegment_sentence_aware_splits_after_sentence_punctuation() -> None:
    segment = FakeSegment(
        text='Hello world. "Next!" Final line',
        start_seconds=0.0,
        end_seconds=6.0,
        is_edited=False,
        words=[
            {"word": "Hello", "start": 0.0, "end": 1.0},
            {"word": "world.", "start": 1.0, "end": 2.0},
            {"word": '"Next!"', "start": 2.0, "end": 3.0},
            {"word": "Final", "start": 3.0, "end": 4.0},
            {"word": "line", "start": 4.0, "end": 5.0},
        ],
    )

    segments_aware = resegment_transcript(
        [segment],
        max_words=8,
        max_duration=10.0,
        max_chars=80,
        sentence_aware=True,
    )
    assert [c.text for c in segments_aware] == ["Hello world.", '"Next!"', "Final line"]

    segments_unaware = resegment_transcript(
        [segment],
        max_words=8,
        max_duration=10.0,
        max_chars=80,
        sentence_aware=False,
    )
    assert [c.text for c in segments_unaware] == ['Hello world. "Next!" Final line']


def test_resegment_edited_segment_interpolates_proportionally_by_character_length() -> None:
    # Total characters: "hi"(2) + "wonderful"(9) + "ok"(2) -> let's use "a"(1) + "bbb"(3) = 4
    # Over [10.0, 14.0]: "a" -> [10.0, 11.0], "bbb" -> [11.0, 14.0]
    segment = FakeSegment(
        text="a bbb",
        start_seconds=10.0,
        end_seconds=14.0,
        is_edited=True,
        words=[
            {"word": "old", "start": 10.0, "end": 10.2},
            {"word": "words", "start": 10.2, "end": 14.0},
        ],
    )

    result = resegment_transcript(
        [segment],
        max_words=1,
        max_duration=10.0,
        max_chars=80,
        sentence_aware=False,
    )

    assert len(result) == 2
    assert result[0].text == "a"
    assert result[0].start_seconds == 10.0
    assert result[0].end_seconds == 11.0
    assert result[1].text == "bbb"
    assert result[1].start_seconds == 11.0
    assert result[1].end_seconds == 14.0


def test_resegment_unedited_segment_without_words_falls_back_to_interpolation() -> None:
    segment = FakeSegment(
        text="one two",
        start_seconds=2.0,
        end_seconds=6.0,
        is_edited=False,
        words=[],
    )

    result = resegment_transcript(
        [segment],
        max_words=1,
        max_duration=10.0,
        max_chars=80,
        sentence_aware=False,
    )

    assert [(c.start_seconds, c.end_seconds, c.text) for c in result] == [
        (2.0, 4.0, "one"),
        (4.0, 6.0, "two"),
    ]


def test_render_srt_csv_txt_formatting() -> None:
    segment = FakeSegment(
        text='Hello, "world"\nTwo words',
        start_seconds=0.0,
        end_seconds=4.0,
        is_edited=False,
        words=[
            {"word": "Hello,", "start": 0.0, "end": 1.0},
            {"word": '"world"', "start": 1.0, "end": 2.0},
            {"word": "Two", "start": 2.0, "end": 3.0},
            {"word": "words", "start": 3.0, "end": 4.0},
        ],
    )
    result = resegment_transcript(
        [segment],
        max_words=2,
        max_duration=10.0,
        max_chars=80,
        sentence_aware=False,
    )

    srt = render_srt(result)
    assert srt == (
        "1\n"
        "00:00:00,000 --> 00:00:02,000\n"
        'Hello, "world"\n\n'
        "2\n"
        "00:00:02,000 --> 00:00:04,000\n"
        "Two words\n"
    )

    txt = render_txt(result)
    assert txt == 'Hello, "world"\nTwo words\n'

    csv_text = render_csv(result)
    rows = list(csv.reader(io.StringIO(csv_text)))
    assert rows == [
        ["start", "end", "text"],
        ["00:00:00.000", "00:00:02.000", 'Hello, "world"'],
        ["00:00:02.000", "00:00:04.000", "Two words"],
    ]
    assert "\r\n" in csv_text


def test_build_export_payload_single_and_zip() -> None:
    segment = FakeSegment(
        text="Hello world",
        start_seconds=0.0,
        end_seconds=2.0,
        is_edited=False,
        words=[
            {"word": "Hello", "start": 0.0, "end": 1.0},
            {"word": "world", "start": 1.0, "end": 2.0},
        ],
    )

    single = build_export_payload(
        "interview.recording.mp3",
        [segment],
        formats=[ExportFormat.SRT],
        max_words=8,
        max_duration=10.0,
        max_chars=80,
        sentence_aware=True,
    )
    assert single.filename == "interview.recording.srt"
    assert single.media_type == "application/x-subrip; charset=utf-8"
    assert b"00:00:00,000 --> 00:00:02,000" in single.content

    bundle = build_export_payload(
        "interview.mp3",
        [segment],
        formats=[ExportFormat.TXT, ExportFormat.CSV, ExportFormat.SRT],
        max_words=8,
        max_duration=10.0,
        max_chars=80,
        sentence_aware=True,
    )
    assert bundle.filename == "interview-transcript.zip"
    assert bundle.media_type == "application/zip"

    with zipfile.ZipFile(io.BytesIO(bundle.content)) as zf:
        assert zf.namelist() == ["interview.txt", "interview.csv", "interview.srt"]
        assert zf.read("interview.txt").decode("utf-8") == "Hello world\n"
