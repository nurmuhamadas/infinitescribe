# MyScribe

MyScribe is a web-based app for transcribing audio or videos into text.

The repository holds two independent sibling applications:

- [`myscribe-fe/`](myscribe-fe/README.md) — React single-page frontend.
- [`myscribe-be/`](myscribe-be/README.md) — FastAPI API backed by PostgreSQL 18.

Each application has its own dependency lockfile and README. This root README
is the runbook: prerequisites, environment setup, startup order, the expected
connected state, port-conflict recovery, and fresh-clone verification. Commands
live in the application README that owns them, so each command has exactly one
copy to keep current.

## Prerequisites

- **Node.js and pnpm.** The versions are pinned in `myscribe-fe/.nvmrc` and
  `myscribe-fe/package.json`. Use `nvm use` inside `myscribe-fe/`; it does not
  change your global Node default, and the preinstall check rejects a different
  version.
- **Python and uv.** The version is pinned in `myscribe-be/.python-version`. uv
  creates and syncs the backend virtual environment.
- **Docker Engine with Compose.** It runs PostgreSQL 18; the image is pinned in
  `myscribe-be/compose.yaml`. A host PostgreSQL installation is not required.

## Environment setup

Both applications start from their committed defaults. Copy an application's
example environment file to `.env` in the same directory only when a value needs
to change:

- Backend: `myscribe-be/.env.example` → `myscribe-be/.env`. This copy is
  required before starting the database, because Compose reads the same file.
- Frontend: `myscribe-fe/.env.example` → `myscribe-fe/.env`. This copy is
  optional; the proxy and default API base URL work without it.

The example files are the only place the variables and their defaults are
documented. Real `.env` files are git-ignored.

## Startup order

Start the stack in this order. Each step names the outcome and links to the one
README that owns the command.

1. **Database.** From `myscribe-be/`, start PostgreSQL 18 with the
   backend-owned Compose file and wait for its health check to report ready.
   Command: [backend README → Database](myscribe-be/README.md#database).
2. **Backend.** From `myscribe-be/`, sync dependencies and run the API on port
   `8000`. Command: [backend README → Run](myscribe-be/README.md#run).
3. **Frontend.** From `myscribe-fe/`, install dependencies and start the Vite
   development server on port `5173`. Commands:
   [frontend README → Commands](myscribe-fe/README.md#commands).

```text
PostgreSQL :5432  ←  FastAPI :8000  ←  browser :5173
```

The backend does not need the database to answer its liveness check, so it can
start before PostgreSQL is ready. The frontend can start before the backend and
will retry automatically.

## Expected connected state

Open <http://localhost:5173>. The Home view reports:

> Connected to the backend — health reports ok

The same wiring can be checked from the command line through the dev proxy:

| URL                           | Expected body       |
| ----------------------------- | ------------------- |
| <http://localhost:8000/health> | `{"status":"ok"}`   |
| <http://localhost:8000/api/v1> | `{"version":"v1"}`  |
| <http://localhost:5173/health> | `{"status":"ok"}`   |
| <http://localhost:5173/api/v1> | `{"version":"v1"}`  |

The status polls every five seconds. Stopping the backend changes it to
"Backend unavailable (HTTP 502)" through the proxy without a reload.
Configuration that bypasses the proxy is covered in
[frontend README → API configuration](myscribe-fe/README.md#api-configuration).

## Database port conflict

The default host port is recorded in `myscribe-be/.env.example`. If another
PostgreSQL already listens there, starting the database container fails to bind
the port and the container exits.

Detect the conflict:

```bash
cd myscribe-be
docker compose ps
docker compose logs postgres
ss -ltnp | grep ':5432'
```

The Compose error names the port (`bind: address already in use`), and
`ss -ltnp` shows the process holding it. Resolve it either way:

- **Free the port.** Stop the other service, for example
  `sudo systemctl stop postgresql` for a host installation, or
  `docker stop <container>` for another container.
- **Move MyScribe's database.** Set `MYSCRIBE_DB_PORT` to a free host port in
  `myscribe-be/.env`, then restart the database and backend. Compose publishes
  that host port, and the backend reads the same setting, so both follow the
  change; the container-internal port stays `5432`.

## Verification gates

Both applications expose one command that runs every required gate; the
application READMEs own them:

- [Frontend README → Commands](myscribe-fe/README.md#commands) — formatting,
  lint, type check, and production build.
- [Backend README → Checks](myscribe-be/README.md#checks) — tests, lint,
  formatting, and strict typing.
- [Backend README → Database](myscribe-be/README.md#database) — the Alembic
  version check proves the async migration environment connects to the running
  database.

## Fresh-clone verification

Follow this checklist from a clean checkout before changing infrastructure. Every
item points at the section that owns its command.

- [ ] Clone the repository and enter it.
- [ ] Install frontend dependencies and start the development server:
      [frontend README → Commands](myscribe-fe/README.md#commands).
- [ ] Sync backend dependencies and start the API:
      [backend README → Run](myscribe-be/README.md#run).
- [ ] Start the database: [backend README → Database](myscribe-be/README.md#database).
- [ ] Open <http://localhost:5173> and confirm the
      [expected connected state](#expected-connected-state).
- [ ] Run every frontend gate:
      [frontend README → Commands](myscribe-fe/README.md#commands).
- [ ] Run every backend check:
      [backend README → Checks](myscribe-be/README.md#checks).
- [ ] Prove the async migration environment connects:
      [backend README → Database](myscribe-be/README.md#database).

## Documentation map

- Application run instructions: [`myscribe-fe/README.md`](myscribe-fe/README.md)
  and [`myscribe-be/README.md`](myscribe-be/README.md).
- Database decision: [`docs/adr/0001-async-sqlalchemy-asyncpg-postgresql-18.md`](docs/adr/0001-async-sqlalchemy-asyncpg-postgresql-18.md).
- Coding standards: [`CODING_STANDARDS.md`](CODING_STANDARDS.md).
- Agent conventions: [`AGENTS.md`](AGENTS.md) and [`docs/agents/`](docs/agents/).
