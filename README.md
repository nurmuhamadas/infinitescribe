# InfiniteScribe

InfiniteScribe is a self-hosted web app for transcribing audio and video recordings
into text locally using open-weight speech-to-text models.

Organize recordings into **Projects** and nested **Folders**, upload **Files**
for local transcription, review and edit timestamped **Segments**, and export
**Transcripts** as `TXT`, `CSV`, or `SRT`.

For complete guides, configuration details, and troubleshooting, read the
[documentation](https://infinitescribe.nurmuhamadas.dev/docs/).

## Quick Installation

Run InfiniteScribe locally with a single command using
[uv](https://docs.astral.sh/uv/):

```bash
uvx --python 3.12 infinitescribe
```

That starts the local server on <http://127.0.0.1:8000>, initializes the
embedded SQLite database automatically, and opens InfiniteScribe in your
browser. No PostgreSQL daemon, Node.js installation, or separate `ffmpeg`
install is required — media probing uses built-in PyAV.

On first launch, open **Settings** (`/settings`) to download a local
**Transcription Model** (`tiny`, `base`, `small`, `medium`, `large-v3`, or
`large-v3-turbo`) with live progress tracking. Once downloaded, transcription
runs completely offline on your machine.

### CLI options

```bash
uvx --python 3.12 infinitescribe --host 127.0.0.1 --port 8000 --data-dir /path/to/data --no-browser
```

| Flag           | Default                               | Environment variable      | Purpose                                                  |
| -------------- | ------------------------------------- | ------------------------- | -------------------------------------------------------- |
| `--host`       | `127.0.0.1`                           | `INFINITESCRIBE_HOST`     | Host interface to bind                                   |
| `--port`       | `8000`                                | `INFINITESCRIBE_PORT`     | Port to listen on                                        |
| `--data-dir`   | OS user data dir (via `platformdirs`) | `INFINITESCRIBE_DATA_DIR` | Location for `infinitescribe.db` and uploaded `storage/` |
| `--no-browser` | `false`                               | —                         | Skip opening the browser automatically on startup        |

## Project Status

InfiniteScribe is in active early development. Here is what works today:

- **Projects & Folders:** create, rename, move, search, and delete **Projects**
  and nested **Folders**.
- **Files & Media Playback:** upload audio/video **Files**, validate media
  locally with built-in PyAV, search within a **Project** or **Folder**, stream
  stored audio with HTTP Range support, and download original recordings.
- **Local Transcription & Model Manager:** download, manage, and delete
  **Transcription Models** in `/settings`, transcribe **Files** in the background
  with `faster-whisper`, track live progress via Server-Sent Events (SSE), and
  retry failed transcriptions.
- **Transcript Editing & Export:** view and edit timestamped **Segments**, and
  export completed **Transcripts** to `TXT`, `CSV`, or `SRT` with configurable
  re-segmentation (`max_words`, `max_duration`, `max_chars`, `sentence_aware`).
- **Single-command & Container Packaging:** embedded SQLite with automatic
  migrations, bundled SPA served by FastAPI via `uvx --python 3.12 infinitescribe`, and a
  single-container Docker build.

**Not yet built / planned:** InfiniteScribe currently targets single-user local
usage — authentication and multi-user deployments are not yet implemented. See
the [issue tracker](https://github.com/nurmuhamadas/infinitescribe/issues) for
upcoming work.

## Tech Stack

| Layer         | Stack                                                                                   |
| ------------- | --------------------------------------------------------------------------------------- |
| Frontend      | React 19, Vite, TypeScript 7, React Router 8, TanStack Query, Tailwind CSS 4, shadcn/ui |
| Backend       | Python 3.12, FastAPI, SQLAlchemy 2 (async), Alembic, Pydantic Settings                  |
| Transcription | `faster-whisper` (local speech-to-text) + PyAV (built-in media probing)                 |
| Database      | Embedded SQLite (`aiosqlite`, WAL mode, automatic Alembic migrations)                   |
| Docs & Site   | Astro, Starlight, Tailwind CSS 4 (`infinitescribe-web/`)                                |

## Advanced Configuration

Settings load from `INFINITESCRIBE_*` environment variables and an optional
`.env` file (see [`infinitescribe-be/.env.example`](infinitescribe-be/.env.example)).

| Variable                               | Default                                            | Purpose                                                    |
| -------------------------------------- | -------------------------------------------------- | ---------------------------------------------------------- |
| `INFINITESCRIBE_APP_NAME`              | `InfiniteScribe API`                               | FastAPI application title                                  |
| `INFINITESCRIBE_API_V1_PREFIX`         | `/api/v1`                                          | Versioned API route prefix                                 |
| `INFINITESCRIBE_CORS_ORIGINS`          | `["http://localhost:5173"]`                        | Allowed CORS origins for browser calls                     |
| `INFINITESCRIBE_DATA_DIR`              | OS user data dir (`platformdirs`)                  | Base location for `infinitescribe.db` and `storage/`       |
| `INFINITESCRIBE_STORAGE_DIR`           | `<data_dir>/storage`                               | Custom location for uploaded **Files**                     |
| `INFINITESCRIBE_DATABASE_URL`          | `sqlite+aiosqlite:///<data_dir>/infinitescribe.db` | Custom SQLAlchemy async SQLite URL                         |
| `INFINITESCRIBE_AUTO_MIGRATE`          | `true`                                             | Run `alembic upgrade head` automatically on server startup |
| `INFINITESCRIBE_MAX_UPLOAD_SIZE_BYTES` | `524288000` (500 MB)                               | Maximum allowed upload size per **File** in bytes          |
| `INFINITESCRIBE_WHISPER_CACHE_DIR`     | `~/.cache/huggingface/hub`                         | Custom local cache location for **Transcription Models**   |
| `INFINITESCRIBE_STATIC_DIR`            | Bundled `infinitescribe/static/` (when present)    | Custom location for a built frontend SPA                   |
| `INFINITESCRIBE_HOST`                  | `127.0.0.1`                                        | Default host interface to bind                             |
| `INFINITESCRIBE_PORT`                  | `8000`                                             | Default port to listen on                                  |

### Custom data and model directories

By default, InfiniteScribe stores `infinitescribe.db` and uploaded `storage/`
in the OS-standard user data directory resolved via
`platformdirs.user_data_path("InfiniteScribe", appauthor=False)`. Set
`INFINITESCRIBE_DATA_DIR` (or pass `--data-dir`) to move both, or override
`INFINITESCRIBE_STORAGE_DIR` and `INFINITESCRIBE_DATABASE_URL` individually.

For **Transcription Models**, the backend checks:

1. `INFINITESCRIBE_WHISPER_CACHE_DIR`
2. `HF_HUB_CACHE`
3. `$HF_HOME/hub`
4. `~/.cache/huggingface/hub`

### Single-container Docker

Run InfiniteScribe in a single container with persistent storage mounted at
`/data`:

```bash
docker compose up -d --build
```

Or build and run directly with Docker:

```bash
docker build -t infinitescribe .
docker run -d --name infinitescribe \
  -p 8000:8000 \
  -v infinitescribe_data:/data \
  infinitescribe
```

The container listens on <http://localhost:8000>, persists SQLite data and
uploaded **Files** in `/data`, and includes a `/health` check.

### CUDA GPU setup

InfiniteScribe uses `ctranslate2.get_cuda_device_count()` to detect NVIDIA
GPUs. When CUDA 12 and cuDNN 9 runtime libraries are available, transcription
runs on GPU; otherwise it runs on CPU (including on macOS). If a job hits a
CUDA out-of-memory error, InfiniteScribe automatically retries on CPU with
`int8` quantization and reports the fallback in `/settings`.

Verify CUDA detection from `infinitescribe-be/`:

```bash
nvidia-smi
uv run python -c "import ctranslate2; print(ctranslate2.get_cuda_device_count())"
```

## Development

### Prerequisites

- **Node.js `24.24.0` and pnpm `12.28.0`** — pinned in
  `infinitescribe-fe/.nvmrc` and `infinitescribe-fe/package.json`. Run `nvm use`
  inside `infinitescribe-fe/` (the preinstall check rejects other Node versions).
- **Python `3.12` and [uv](https://docs.astral.sh/uv/)** — pinned in
  `infinitescribe-be/.python-version`.

### Run the backend and frontend dev servers

```bash
git clone https://github.com/nurmuhamadas/infinitescribe.git
cd infinitescribe

cp infinitescribe-be/.env.example infinitescribe-be/.env   # optional; defaults work without it
cp infinitescribe-fe/.env.example infinitescribe-fe/.env   # optional; defaults work without it
```

Terminal 1 (`infinitescribe-be/`):

```bash
cd infinitescribe-be
uv sync
uv run uvicorn infinitescribe.main:app --reload
```

Terminal 2 (`infinitescribe-fe/`):

```bash
cd infinitescribe-fe
nvm use
pnpm install
pnpm dev
```

FastAPI runs on <http://localhost:8000> (auto-migrating SQLite on startup), and
Vite serves the frontend on <http://localhost:5173>, proxying `/api` and
`/health` to port `8000`.

```text
SQLite (infinitescribe.db)  ←  FastAPI :8000  ←  browser :5173
```

### Verification gates

Run the same checks CI runs before opening a pull request:

From `infinitescribe-be/`:

```bash
make check
```

Runs `ruff check .`, `ruff format --check .`, `mypy` (strict), and `pytest`
(using disposable temporary SQLite files — no external database required).

From `infinitescribe-fe/`:

```bash
pnpm check
```

Runs `format:check`, `lint` (`--max-warnings 0`), `typecheck`, Vitest unit
tests, and `build`.

From `infinitescribe-web/`:

```bash
pnpm check
```

Runs `format:check`, `lint`, `astro check`, unit/SEO tests, `astro build`, and
smoke tests.

## Project Layout

```text
infinitescribe/
├── infinitescribe-fe/    # React single-page frontend
├── infinitescribe-be/    # FastAPI API, transcription worker, CLI, and Alembic migrations
├── infinitescribe-web/   # Public landing page and Starlight docs site
├── Dockerfile            # Multi-stage single-container build (SPA + FastAPI)
├── docker-compose.yml    # Single-container local Docker Compose setup
├── docs/
│   ├── adr/              # Architecture Decision Records
│   └── agents/           # AI coding agent conventions
├── .github/              # CI workflow, issue templates, and PR template
├── GLOSSARY.md           # Canonical domain terminology
├── CODING_STANDARDS.md   # Code review judgement calls beyond linters
├── CONTRIBUTING.md       # How to contribute
├── CODE_OF_CONDUCT.md    # Community standards
├── SECURITY.md           # Private vulnerability reporting
└── LICENSE               # GNU AGPL v3.0 (AGPL-3.0-only)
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

- Complete documentation: [infinitescribe.nurmuhamadas.dev/docs](https://infinitescribe.nurmuhamadas.dev/docs/)
- App guides: [`infinitescribe-be/README.md`](infinitescribe-be/README.md),
  [`infinitescribe-fe/README.md`](infinitescribe-fe/README.md), and
  [`infinitescribe-web/README.md`](infinitescribe-web/README.md)
- Domain glossary: [`GLOSSARY.md`](GLOSSARY.md)
- Coding standards: [`CODING_STANDARDS.md`](CODING_STANDARDS.md)
- Architecture Decision Records:
  - [`0002-in-process-transcription-worker-and-sse.md`](docs/adr/0002-in-process-transcription-worker-and-sse.md)
  - [`0003-word-level-timestamps-for-export-resegmentation.md`](docs/adr/0003-word-level-timestamps-for-export-resegmentation.md)
  - [`0004-separate-infinitescribe-web-from-infinitescribe-fe.md`](docs/adr/0004-separate-infinitescribe-web-from-infinitescribe-fe.md)
  - [`0005-embedded-sqlite-aiosqlite-and-auto-migrations.md`](docs/adr/0005-embedded-sqlite-aiosqlite-and-auto-migrations.md)

## License

Licensed under the [GNU Affero General Public License v3.0](LICENSE)
(`AGPL-3.0-only`).

- **Commercial licensing:** If you want to embed, distribute, or host
  InfiniteScribe without AGPL-3.0 source-disclosure obligations, open an issue
  or reach out to the maintainer on GitHub to request a separate commercial
  license.
- **Trademarks:** The InfiniteScribe name and logo are not covered by the
  AGPL-3.0 code license. Forks and derivative distributions must use a different
  name and logo.
