# Use an in-process sequential transcription worker and SSE for progress

- **Status:** Accepted
- **Date:** 2026-12-17

## Context

Transcribing a **File** with `faster-whisper` and decoding media with `ffmpeg`
are synchronous, CPU/GPU-heavy operations that must not block FastAPI's async
event loop (see [ADR 0005](./0005-embedded-sqlite-aiosqlite-and-auto-migrations.md)).
The UI must also show the newly submitted **File** immediately and display live
transcription progress without interval polling against the backend.

InfiniteScribe is a single-user local application running one FastAPI process and
embedded SQLite, so operational simplicity and avoiding GPU/CPU out-of-memory
errors matter more than horizontal worker scaling.

## Decision

Run transcription jobs in an in-process sequential background worker owned by
FastAPI's `lifespan`, backed by SQLite state, and push live status and
progress updates to clients over Server-Sent Events (SSE).

- On upload, the API stores the media file, inserts the **File** row with
  `status = "queued"`, enqueues its ID, and returns immediately.
- A single background worker thread consumes queued **Files** one at a time,
  running `faster-whisper` off the ASGI event loop and computing progress
  percentage from `segment.end / duration` as segments are yielded.
- On backend startup, any `queued` **Files** are re-enqueued automatically; any
  interrupted `processing` **Files** are marked `failed` so the user can retry
  explicitly.
- Deleting a `processing` **File** signals the worker to cancel/discard the
  in-flight job and cleans up the media file on disk.
- Clients subscribe to an SSE stream (`EventSource`) for status transitions and
  progress updates rather than polling on a timer.

## Considered options

- **Redis + Celery / ARQ external worker (rejected).** Provides durable
  distributed queues and multi-worker scaling, but adds a broker service,
  separate worker process, and deployment complexity that a single-user local
  app does not need.
- **WebSockets for progress updates (rejected).** Progress updates are strictly
  server-to-client. SSE works over standard HTTP with native browser
  `EventSource` reconnection and avoids bidirectional socket state management.
- **Client-side interval polling (rejected).** Adds unnecessary backend traffic
  and coarser status updates when SSE provides immediate push delivery.

## Consequences

- Only one **File** transcribes at a time, preventing local CPU/GPU memory
  exhaustion at the cost of queueing concurrent uploads.
- If InfiniteScribe later moves to multi-user or multi-process deployment, the
  in-process queue and SSE fan-out will need to be replaced by a shared broker
  (such as Redis pub/sub + external workers); keeping job state in SQLite
  keeps that seam clean.
