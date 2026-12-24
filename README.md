# InfiniteScribe

InfiniteScribe is a self-hosted web app for transcribing audio and video recordings
into text locally using open-weight speech-to-text models.

Organize recordings into **Projects** and nested **Folders**, upload **Files**
for local transcription, review and edit timestamped **Segments**, and export
**Transcripts** as `TXT`, `CSV`, or `SRT`.

## Project Status

InfiniteScribe is in active early development. Here is what works today on `main`:

- **Projects & Folders:** create, rename, move, search, and delete **Projects**
  and nested **Folders**.
- **Files & Media Playback:** upload audio/video **Files**, search within a
  **Project** or **Folder**, stream stored audio with HTTP Range support, and
  download original recordings.
- **Local Transcription:** transcribe **Files** in the background with
  `faster-whisper`, track live progress via Server-Sent Events (SSE), and retry
  failed transcriptions.
- **Transcript Editing & Export:** view and edit timestamped **Segments**, and
  export completed **Transcripts** to `TXT`, `CSV`, or `SRT` with configurable
  re-segmentation (`max_words`, `max_duration`, `max_chars`, `sentence_aware`).
- **Settings & Capabilities:** appearance preferences and local
  **Transcription Model** / media capability status checks.

**Not yet built / planned:** InfiniteScribe currently targets single-user local
development only — authentication, multi-user deployments, and production
container packaging are not yet implemented. See the
[issue tracker](https://github.com/nurmuhamadas/infinitescribe/issues) for upcoming
work.

## Tech Stack

| Layer         | Stack                                                                                   |
| ------------- | --------------------------------------------------------------------------------------- |
| Frontend      | React 19, Vite, TypeScript 7, React Router 8, TanStack Query, Tailwind CSS 4, shadcn/ui |
| Backend       | Python 3.12, FastAPI, SQLAlchemy 2 (async), Alembic, Pydantic Settings                  |
| Transcription | `faster-whisper` (local speech-to-text)                                                 |
| Database      | PostgreSQL 18 (via Docker Compose)                                                      |

## Prerequisites

Install these tools before running InfiniteScribe locally:

- **Node.js `24.24.0` and pnpm `12.28.0`** — pinned in `infinitescribe-fe/.nvmrc` and
  `infinitescribe-fe/package.json`. Run `nvm use` inside `infinitescribe-fe/` (the
  preinstall check rejects other Node versions).
- **Python `3.12` and [uv](https://docs.astral.sh/uv/)** — pinned in
  `infinitescribe-be/.python-version`. `uv` creates and syncs the backend virtual
  environment automatically.
- **Docker Engine with Compose** — runs PostgreSQL 18 using the pinned image in
  `infinitescribe-be/compose.yaml`. A host PostgreSQL installation is not required.

## Quick Start

### 1. Clone the repository and create `.env` files

```bash
git clone https://github.com/nurmuhamadas/infinitescribe.git
cd infinitescribe

cp infinitescribe-be/.env.example infinitescribe-be/.env   # required before starting PostgreSQL
cp infinitescribe-fe/.env.example infinitescribe-fe/.env   # optional; defaults work without it
```

### 2. Start PostgreSQL, run migrations, and start the backend

```bash
cd infinitescribe-be
docker compose up -d
uv sync
uv run alembic upgrade head
uv run uvicorn app.main:app --reload
```

The API listens on <http://localhost:8000>.

### 3. Install frontend dependencies and start the dev server

In a second terminal:

```bash
cd infinitescribe-fe
nvm use
pnpm install
pnpm dev
```

The web app listens on <http://localhost:5173>.

```text
PostgreSQL :5432  ←  FastAPI :8000  ←  browser :5173
```

### 4. Verify the connection

Open <http://localhost:5173>. The **Overview** dashboard should display:

- The backend health indicator in the header:
  > Connected to the backend — health reports ok
- Summary metrics (`0.0 hrs` **Total transcribed**, `0` **Completed files**,
  and `0` **Projects** on a fresh database).
- The **Recent files** section showing the **No files yet** empty state (or up
  to 5 most recently uploaded **Files** across your **Projects**).

You can also check the endpoints directly:

| URL                                      | Expected response (fresh database)                                                                |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------- |
| <http://localhost:8000/health>           | `{"status":"ok"}`                                                                                 |
| <http://localhost:8000/api/v1>           | `{"version":"v1"}`                                                                                |
| <http://localhost:8000/api/v1/dashboard> | `{"completed_duration_seconds":0.0,"completed_file_count":0,"project_count":0,"recent_files":[]}` |
| <http://localhost:5173/health>           | `{"status":"ok"}`                                                                                 |
| <http://localhost:5173/api/v1>           | `{"version":"v1"}`                                                                                |
| <http://localhost:5173/api/v1/dashboard> | `{"completed_duration_seconds":0.0,"completed_file_count":0,"project_count":0,"recent_files":[]}` |

The backend does not need PostgreSQL to answer `/health`, and the frontend
polls every five seconds and retries automatically.

## Environment Setup

Both apps ship with working defaults in their `.env.example` files:

- **Backend (`infinitescribe-be/.env.example` → `infinitescribe-be/.env`):** required
  before running `docker compose up -d`. Compose reads the same file as the
  FastAPI app so database settings cannot drift apart.
- **Frontend (`infinitescribe-fe/.env.example` → `infinitescribe-fe/.env`):** optional.
  `VITE_API_BASE_URL` defaults to `/api/v1` and uses Vite's dev proxy. Set an
  absolute URL (such as `http://localhost:8000/api/v1`) to bypass the proxy and
  use CORS instead.

Real `.env` files are git-ignored.

## Verification Gates

Run the same checks CI runs before opening a pull request.

From `infinitescribe-fe/`:

```bash
pnpm check
```

Runs formatting (`format:check`), lint (`--max-warnings 0`), typecheck, Vitest
unit tests, and the production build. See
[`infinitescribe-fe/README.md`](infinitescribe-fe/README.md) for individual commands.

From `infinitescribe-be/` (with PostgreSQL running):

```bash
make check
```

Runs `ruff check .`, `ruff format --check .`, `mypy` (strict), and `pytest`. To
run database-free unit tests only:

```bash
uv run pytest -m "not database"
```

See [`infinitescribe-be/README.md`](infinitescribe-be/README.md) for full backend and
Alembic instructions.

## Troubleshooting

### Database port `5432` is already in use

If another PostgreSQL instance already binds port `5432`, `docker compose up -d`
fails with an `address already in use` bind error. Find what holds the port:

```bash
ss -ltnp | grep ':5432'
```

Resolve it either way:

- **Free the port:** stop the host service (`sudo systemctl stop postgresql`) or
  the conflicting container (`docker stop <container>`).
- **Change InfiniteScribe's port:** update `INFINITESCRIBE_DB_PORT` in `infinitescribe-be/.env`,
  then restart the database and backend. Both Compose and FastAPI read that
  setting while the container-internal port stays `5432`.

## Project Layout

```text
infinitescribe/
├── infinitescribe-fe/          # React single-page frontend
├── infinitescribe-be/          # FastAPI API, transcription worker, and Alembic migrations
├── docs/
│   ├── adr/              # Architecture Decision Records
│   └── agents/           # AI coding agent conventions
├── .github/              # CI workflow, issue templates, and PR template
├── GLOSSARY.md           # Canonical domain terminology
├── CODING_STANDARDS.md   # Code review judgement calls beyond linters
├── CONTRIBUTING.md       # How to contribute
├── CODE_OF_CONDUCT.md    # Community standards
├── SECURITY.md           # Private vulnerability reporting
└── LICENSE               # MIT License
```

## Contributing

Contributions are welcome! Please read [`CONTRIBUTING.md`](CONTRIBUTING.md)
before opening a pull request, and follow our
[`Code of Conduct`](CODE_OF_CONDUCT.md).

- Found a bug or have an idea? Open an issue using the templates in
  [`.github/ISSUE_TEMPLATE/`](.github/ISSUE_TEMPLATE/).
- Using an AI coding agent? Point it to [`AGENTS.md`](AGENTS.md).

## Security

Please do not report security vulnerabilities in public issues. See
[`SECURITY.md`](SECURITY.md) for private reporting instructions.

## Documentation Map

- App guides: [`infinitescribe-fe/README.md`](infinitescribe-fe/README.md) and
  [`infinitescribe-be/README.md`](infinitescribe-be/README.md)
- Domain glossary: [`GLOSSARY.md`](GLOSSARY.md)
- Coding standards: [`CODING_STANDARDS.md`](CODING_STANDARDS.md)
- Architecture Decision Records:
  - [`0002-in-process-transcription-worker-and-sse.md`](docs/adr/0002-in-process-transcription-worker-and-sse.md)
  - [`0003-word-level-timestamps-for-export-resegmentation.md`](docs/adr/0003-word-level-timestamps-for-export-resegmentation.md)
  - [`0005-embedded-sqlite-aiosqlite-and-auto-migrations.md`](docs/adr/0005-embedded-sqlite-aiosqlite-and-auto-migrations.md)

## License

Licensed under the [MIT License](LICENSE).
