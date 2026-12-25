# InfiniteScribe backend

FastAPI backend for InfiniteScribe. Python 3.12, dependencies managed with uv.

## Run

```bash
uv sync
uv run uvicorn infinitescribe.main:app --reload
# Or launch via the CLI (serves bundled SPA if present and opens the browser):
uv run infinitescribe --host 127.0.0.1 --port 8000 --no-browser
```

Settings load from `INFINITESCRIBE_*` environment variables and an optional `.env`.
Set `INFINITESCRIBE_STATIC_DIR` to serve a built frontend SPA (or rely on the
bundled `infinitescribe/static/` directory created when building the wheel). Without a
static directory, FastAPI runs API-only for local Vite HMR development.
`GET /health` is a database-free liveness check; the versioned API is mounted
under `/api/v1` (serving the dashboard summary, Projects, Folders, Files,
Transcript Segments, export, and system capabilities).

## Database

The backend uses embedded SQLite via `aiosqlite` with `PRAGMA journal_mode=WAL`,
`PRAGMA foreign_keys=ON`, and `PRAGMA busy_timeout=5000` enabled on every
connection.

By default, both the SQLite database file (`infinitescribe.db`) and uploaded
`File` storage (`storage/`) live in the OS-standard user data directory resolved
via `platformdirs.user_data_path("InfiniteScribe", appauthor=False)`. Override
them with `INFINITESCRIBE_DATA_DIR`, `INFINITESCRIBE_STORAGE_DIR`,
`INFINITESCRIBE_DATABASE_URL`, or `.env` (see `.env.example`).

FastAPI's `lifespan` creates missing parent directories and runs
`alembic upgrade head` automatically before starting `TranscriptionWorker` when
`INFINITESCRIBE_AUTO_MIGRATE=true` (the default). Set
`INFINITESCRIBE_AUTO_MIGRATE=false` to skip automatic migrations.

Manual Alembic commands read the same settings-derived URL (`render_as_batch=True`):

```bash
uv run alembic upgrade head
uv run alembic current
```

Migrations live under `infinitescribe/db/migrations/versions/` and cover the `projects`,
`folders`, `files`, and `segments` tables. `alembic revision --autogenerate`
sees models through `infinitescribe/models/__init__.py`, so every model module must be
imported there. Generated revisions are linted and formatted by the `ruff` hooks
in `alembic.ini`.

The backend builds an async SQLAlchemy engine and a session factory at startup
and disposes the engine on shutdown, including when shutdown is triggered by an
error. Handlers get a session from `infinitescribe.dependencies.get_db_session`; the
session commits when the request succeeds and rolls back when it raises, so
handlers never manage the transaction boundary themselves.

The embedded SQLite, `aiosqlite`, and auto-migration choice is recorded in
[ADR-0005](../docs/adr/0005-embedded-sqlite-aiosqlite-and-auto-migrations.md).

## Checks

```bash
make check
```

Runs the same gates as CI in order:

```bash
uv run ruff check .
uv run ruff format --check .
uv run mypy
uv run pytest
```

Tests marked `database` run against a disposable temporary SQLite file created
in pytest's temp directory, migrated to head with Alembic, and cleared between
tests. No external database daemon is required.

## Layout

```text
infinitescribe/
├── core/           # settings
├── db/             # engine, types, declarative base, and migrations
├── models/         # SQLAlchemy tables; import each module in __init__.py
├── routers/        # HTTP endpoints
├── schemas/        # Pydantic request and response models
├── services/       # business logic
└── dependencies.py # shared dependencies, starting with the database session
```
