# Use embedded SQLite with aiosqlite, WAL mode, and startup auto-migrations

- **Status:** Accepted
- **Date:** 2026-12-24

## Context

InfiniteScribe is a single-user, local-first desktop/CLI transcription tool. The
previous setup required PostgreSQL 18 via Docker Compose, `asyncpg`, and manual
Alembic commands before the backend could start. That operational overhead
prevents zero-config local installation and complicates running backend tests.

FastAPI still serves concurrent async requests (including SSE progress streams
and uploads alongside the in-process transcription worker), so database I/O
must remain non-blocking through SQLAlchemy 2.x's asyncio extension.

## Decision

Replace PostgreSQL 18 and `asyncpg` with embedded SQLite via `aiosqlite`, stored
alongside uploaded **Files** in the OS-standard user data directory resolved by
`platformdirs`.

- **Engine configuration:** Every SQLite connection enables
  `PRAGMA journal_mode=WAL`, `PRAGMA foreign_keys=ON`, and
  `PRAGMA busy_timeout=5000` so concurrent reads coexist with worker writes and
  cascading deletes are enforced by the database.
- **Portable schema:** `Project`, `Folder`, `File`, and `Segment` generate
  RFC 9562 UUIDv7 primary keys in Python, store `Segment.words` as standard
  SQLAlchemy `JSON`, normalize `created_at`/`updated_at` to timezone-aware UTC
  via `UTCDateTime`, and enforce case-insensitive sibling `Folder` uniqueness
  (including Project root) by coalescing `NULL` `parent_id` to `""`.
- **Automatic migrations:** Alembic runs with `render_as_batch=True` against a
  single squashed initial SQLite migration. FastAPI's `lifespan` creates parent
  directories and runs `alembic upgrade head` automatically before starting
  `TranscriptionWorker`, controlled by `INFINITESCRIBE_AUTO_MIGRATE` (defaults
  to `true`).
- **Configuration overrides:** Default database and upload storage paths live
  under `platformdirs.user_data_path("InfiniteScribe", appauthor=False)` and can
  be overridden via `INFINITESCRIBE_DATA_DIR`, `INFINITESCRIBE_STORAGE_DIR`,
  `INFINITESCRIBE_DATABASE_URL`, or `.env`.
- **Tests:** Backend tests run against real disposable SQLite files created in
  pytest temporary directories with no external database daemon.

## Considered options

- **PostgreSQL 18 with `asyncpg` and Docker Compose (rejected).** Strong
  concurrency and native `uuidv7()`, `JSONB`, and `NULLS NOT DISTINCT` support,
  which motivated the earlier setup. Rejected for local-first InfiniteScribe
  because requiring Docker or a host PostgreSQL server breaks zero-config
  installation and adds unnecessary operational burden for a single-user app.
- **Synchronous `sqlite3` (rejected).** Avoids the `aiosqlite` dependency, but
  every database statement would either block the ASGI event loop or need manual
  thread offloading in route handlers.
- **Manual Alembic commands on startup (rejected).** Forces users to run a
  separate migration CLI step before launching the app or after upgrading.
  Opt-out auto-migration (`INFINITESCRIBE_AUTO_MIGRATE=false`) preserves manual
  control for tests and custom deployments.

## Consequences

- Local users and CI no longer need Docker or PostgreSQL to run or test the
  backend.
- Single-writer semantics under WAL mode fit a single-user local process and the
  sequential in-process transcription worker; multi-user or multi-process
  deployments would need a client-server database such as PostgreSQL.
- `SQLAlchemy` `render_as_batch=True` is required for future schema migrations
  that alter existing SQLite tables.
