# Use async SQLAlchemy with asyncpg on PostgreSQL 18

- **Status:** Accepted
- **Date:** 2026-12-14

## Context

The backend is a FastAPI application served by an ASGI server, and its workload
is I/O-bound: transcription will wait on uploads, storage, and speech-to-text
engines while serving many requests concurrently. A synchronous database driver
blocks the event loop for every query, so each query would have to be pushed to
a worker thread to keep the server responsive. That offloading is easy to forget
and hides where the concurrency budget is spent.

The scaffold needs a database access path that matches the async server from the
first table, so future domain code does not have to rewrite its data layer.
PostgreSQL is the chosen database because the transcription domain will store
relational data (recordings, transcripts, speakers) and PostgreSQL is the
project's standard operational choice.

## Decision

Use SQLAlchemy 2.x's asyncio extension with the asyncpg driver
(`postgresql+asyncpg`).

- The engine is created once when the application starts and disposed on
  shutdown; request handlers receive an `AsyncSession` from a dependency that
  owns the commit/rollback boundary.
- Alembic uses its async template and reads the same settings-derived database
  URL, so migrations run over the async engine and the URL is not duplicated in
  configuration.
- PostgreSQL 18 is the pinned major version, run as `postgres:18-alpine`
  through the backend-owned Docker Compose file with a `pg_isready` health check
  and a named volume. 18 is the current major version at the time of the
  decision, and nothing in the scaffold depends on a legacy version.

## Considered options

- **Synchronous SQLAlchemy with psycopg 3 or psycopg2 (rejected).** This is the
  simpler and more widely documented path: synchronous sessions, no `await` in
  handlers, and compatibility with the largest set of libraries. It was rejected
  because every query would block the ASGI event loop or need explicit thread
  offloading, and the app is expected to be dominated by concurrent I/O as
  transcription work arrives.
- **Async SQLAlchemy with psycopg 3's async driver (rejected).** It would keep
  the async model while sharing psycopg with the synchronous ecosystem. asyncpg
  was chosen for its native asynchronous protocol implementation and performance
  under concurrent connections.
- **PostgreSQL from a host package instead of Compose (rejected).** A host
  installation couples the project to a machine-specific version and keeps its
  credentials outside the repository. Compose keeps the version, health check,
  volume, and credentials in one committed, reproducible file shared with the
  application's environment file.

## Consequences

- Database-touching handlers are `async`, and a synchronous-only library must be
  wrapped (`run_sync` or a thread offload) at the boundary rather than called
  directly.
- Database-free tests can run without a database because no connection opens
  until a statement runs; tests marked `database` need the Compose database.
  Database readiness is verified operationally through Compose's health check
  and the Alembic version check.
- Swapping drivers later means changing the URL convention and any assumptions
  about the async session; this decision is deliberate, not incidental.
- Database startup and host-port recovery are operational steps in the root
  [runbook](../../README.md), not application code.
