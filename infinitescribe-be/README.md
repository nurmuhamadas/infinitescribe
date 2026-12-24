# InfiniteScribe backend

FastAPI backend for InfiniteScribe. Python 3.12, dependencies managed with uv.

## Run

```bash
uv sync
uv run uvicorn app.main:app --reload
```

Settings load from `INFINITESCRIBE_*` environment variables and an optional `.env`;
the root [runbook](../README.md#environment-setup) covers environment setup.
`GET /health` is a database-free liveness check; the versioned API is mounted
under `/api/v1` (serving the dashboard summary, Projects, Folders, Files,
Transcript Segments, export, and system capabilities).

## Database

PostgreSQL 18 runs through the backend-owned Docker Compose file:

```bash
docker compose up -d
```

Compose reads the backend `.env`, which must exist first (root runbook →
[Environment setup](../README.md#environment-setup)). It interpolates the same
git-ignored file the application loads, so the container and the backend cannot
drift apart. `.env.example` is the only place the local database name, user,
password, and port are documented; Compose fails fast when `.env` is missing
instead of keeping its own copy of the defaults.

Alembic migrates over the async engine and reads the `INFINITESCRIBE_DB_*` settings, so the URL is never duplicated in `alembic.ini`:

```bash
uv run alembic upgrade head
uv run alembic current
```

Migrations live under `app/db/migrations/versions/` and cover the `projects`,
`folders`, `files`, and `segments` tables. `alembic revision --autogenerate`
sees models through `app/models/__init__.py`, so every model module must be
imported there. Generated revisions are linted and formatted by the `ruff` hooks
in `alembic.ini`.

The backend builds an async SQLAlchemy engine and a session factory at startup and disposes the engine on shutdown, including when shutdown is triggered by an error. Handlers get a session from `app.dependencies.get_db_session`; the session commits when the request succeeds and rolls back when it raises, so handlers never manage the transaction boundary themselves. No connection opens until a statement runs, so the app and its database-free
tests run with no database running.

The async SQLAlchemy, asyncpg, and PostgreSQL 18 choice is recorded in [ADR-0001](../docs/adr/0001-async-sqlalchemy-asyncpg-postgresql-18.md).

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

`uv run pytest -m "not database"` runs the unit tests without PostgreSQL. Tests
marked `database` need the Compose database: a session-scoped fixture creates a
disposable `infinitescribe_test` database, runs Alembic to head, and drops it when the
session ends, while application tables are truncated between tests. Plain
`uv run pytest` collects those tests too, so it requires the database.

## Layout

```text
app/
├── core/           # settings
├── db/             # engine, declarative base, and migrations
├── models/         # SQLAlchemy tables; import each module in __init__.py
├── routers/        # HTTP endpoints
├── schemas/        # Pydantic request and response models
├── services/       # business logic
└── dependencies.py # shared dependencies, starting with the database session
```
