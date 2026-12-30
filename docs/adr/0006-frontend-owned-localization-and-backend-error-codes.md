# Frontend-owned localization and backend error codes

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

InfiniteScribe supports multiple **Display Languages** (`en` and `id`) across the
local application (`infinitescribe-fe`) and the public website/docs
(`infinitescribe-web`). However, several user-visible error and diagnostic messages
originate in `infinitescribe-be`: HTTP `4xx`/`5xx` `detail` strings, persisted
`File.error_message` values, model-download and transcription SSE error events, and
`SystemCapabilitiesResponse.compute_warning`.

Translating strings on the backend via `Accept-Language` would split translation
catalogs across two codebases and languages (Python and TypeScript) and still fail to
re-localize persisted `File.error_message` rows when the user switches Display
Language after a job fails.

## Decision

`infinitescribe-fe` owns all application UI translations (using statically bundled
`i18next` resources), and `infinitescribe-be` remains locale-agnostic while emitting
stable machine-readable codes alongside its existing English messages:

- **HTTP errors:** JSON error responses keep `detail` as an English fallback and add
  `error_code` (and optional `error_params`).
- **Persisted transcription errors and SSE events:** `File` stores nullable
  `error_code` and `error_params` alongside `error_message` (added via Alembic
  migration), and file/model SSE events include the same fields.
- **System diagnostics:** `SystemCapabilitiesResponse` includes
  `compute_warning_code` alongside `compute_warning`.

When a known code is present, `infinitescribe-fe` renders the localized message for
the active Display Language; otherwise it falls back to the backend's English text or
a localized generic error message.

## Considered options

- **Backend-side translation via `Accept-Language` (rejected).** Duplicates
  translation catalogs across Python and TypeScript, requires passing locale state on
  every API and SSE request, and freezes persisted `File.error_message` rows in the
  language active at failure time.
- **Frontend-only localization leaving backend strings in English (rejected).** Leaves
  user-facing validation, transcription failure, model download, and CUDA warnings
  untranslated.

## Consequences

- All application copy lives in one TypeScript-typed catalog in `infinitescribe-fe`,
  and switching Display Language immediately re-renders persisted errors and system
  warnings without re-fetching or migrating stored text.
- Existing API consumers and tests that inspect `detail`, `error_message`, or
  `compute_warning` remain backwards-compatible.
- Adding a new user-facing backend error or warning requires defining its code in
  `infinitescribe-be` and adding corresponding `en`/`id` entries in
  `infinitescribe-fe`.
