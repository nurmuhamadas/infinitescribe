# MyScribe backend

FastAPI backend for MyScribe. Python 3.12, dependencies managed with uv.

## Run

```bash
uv sync
uv run uvicorn app.main:app --reload
```

Copy `.env.example` to `.env` to override settings. `GET /health` is a database-free liveness check; the versioned API is mounted under `/api/v1`.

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
├── core/         # settings
├── db/           # database engine, sessions, and migrations (arrives in #5)
├── models/       # SQLAlchemy tables
├── routers/      # HTTP endpoints
├── schemas/      # Pydantic request and response models
└── services/     # business logic
```

Deferred: `app/dependencies.py` will hold shared dependencies, starting with the async database session, once persistence arrives in #5.
