# MyScribe backend

FastAPI backend for MyScribe. Python 3.12, dependencies managed with uv.

## Run

```bash
uv sync
uv run uvicorn app.main:app --reload
```

Copy `.env.example` to `.env` to override settings. `GET /health` is a database-free liveness check; the versioned API is mounted under `/api/v1`.

## Database

PostgreSQL 18 runs through the backend-owned Docker Compose file:

```bash
docker compose up -d
```

Compose and the application read the same git-ignored `.env` file (copy it from
`.env.example`) and share the same defaults: database `myscribe`, user
`myscribe`, password `myscribe`, host port `5432`.

Alembic migrates over the async engine and reads the `MYSCRIBE_DB_*` settings, so the URL is never duplicated in `alembic.ini`:

```bash
uv run alembic upgrade head
uv run alembic current
```

No migrations exist yet; the version check succeeds against the running database and reports nothing.

The backend builds an async SQLAlchemy engine and a session factory at startup and disposes the engine on shutdown. Request handlers get a session from `app.dependencies.get_db_session`. Sessions connect lazily, so the app and its tests run with no database running.

## Checks

```bash
uv run pytest
uv run ruff check .
uv run ruff format --check .
uv run mypy
```

## Layout

```text
app/
├── core/           # settings
├── db/             # engine, session factory, declarative base, and migrations
├── models/         # SQLAlchemy tables
├── routers/        # HTTP endpoints
├── schemas/        # Pydantic request and response models
├── services/       # business logic
└── dependencies.py # shared dependencies, starting with the database session
```
