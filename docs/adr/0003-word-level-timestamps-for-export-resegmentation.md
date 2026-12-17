# Store word-level timestamps for on-the-fly export re-segmentation

- **Status:** Accepted
- **Date:** 2026-12-17

## Context

Users can edit **Segment** text on the **File** detail page and then export a
**Transcript** in TXT, CSV, or SRT while customizing segmentation constraints
(max words, max duration, max characters, and sentence-aware splitting).
Changing export parameters must produce the downloaded file immediately without
re-running the **Transcription Model**.

## Decision

Run `faster-whisper` with `word_timestamps=True` and persist word-level
timestamps alongside each **Segment** in PostgreSQL so export formatting can
re-segment on the fly.

- For unedited **Segments**, the exporter re-groups the stored words using their
  exact word-level start/end timestamps to satisfy the requested max words, max
  duration, max characters, and sentence-boundary rules.
- When a user edits a **Segment**'s text, the exporter preserves the **Segment**'s
  overall `[start, end]` bounds and proportionally interpolates word timestamps
  across the edited words so re-segmentation remains valid without requiring
  forced audio alignment.

## Considered options

- **Re-segment only at original Whisper segment boundaries (rejected).**
  Whisper segments frequently exceed 8 words or 80 characters, so segment-only
  splitting cannot honor fine-grained export limits accurately.
- **Re-run transcription or forced alignment on export/edit (rejected).** Too
  slow for instant downloads and adds heavy runtime dependencies.

## Consequences

- Stored **Transcript** rows are slightly larger because each **Segment** keeps
  its word-level timing array.
- Edited **Segments** have approximate (interpolated) word timings when split
  into smaller export cues, which is acceptable for subtitle/text exports while
  keeping edits instantaneous.
