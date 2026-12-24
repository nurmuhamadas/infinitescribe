export interface QuickstartStep {
  readonly id: string
  readonly stepNumber: string
  readonly title: string
  readonly description: string
  readonly command: string
  readonly note: string
}

export type QuickstartBadgeKind = 'language' | 'license'

export interface QuickstartBadge {
  readonly id: string
  readonly kind: QuickstartBadgeKind
  readonly label: string
  readonly code: string
  readonly detail: string
}

export const QUICKSTART_STEPS: readonly QuickstartStep[] = [
  {
    id: 'backend',
    stepNumber: '01',
    title: 'Clone and start PostgreSQL + the FastAPI backend',
    description:
      'Copy the backend environment file, start PostgreSQL 18 via Docker Compose, run Alembic migrations, and launch the API on port 8000.',
    command: `git clone https://github.com/nurmuhamadas/infinitescribe.git
cd infinitescribe
cp infinitescribe-be/.env.example infinitescribe-be/.env
cd infinitescribe-be
docker compose up -d
uv sync
uv run alembic upgrade head
uv run uvicorn app.main:app --reload`,
    note: 'Requires Docker Compose, Python 3.12 with uv, and ffmpeg/ffprobe.',
  },
  {
    id: 'model',
    stepNumber: '02',
    title: 'Cache a local faster-whisper Transcription Model',
    description:
      'Download any supported model once to your local cache. InfiniteScribe runs with local_files_only=True so recordings and models stay offline.',
    command: `hf download Systran/faster-whisper-small`,
    note: 'Requires the Hugging Face CLI (hf), or use uv run python from the installation guide. Supports tiny through large-v3-turbo on CUDA or CPU.',
  },
  {
    id: 'frontend',
    stepNumber: '03',
    title: 'Start the React web interface',
    description:
      'In a second terminal, install frontend dependencies and open InfiniteScribe locally at http://localhost:5173.',
    command: `cd infinitescribe-fe
nvm use
pnpm install
pnpm dev`,
    note: 'Requires Node.js 24.24.0 and pnpm 12.28.0.',
  },
]

export const QUICKSTART_BADGES: readonly QuickstartBadge[] = [
  {
    id: 'lang-100',
    kind: 'language',
    label: 'Languages',
    code: '100',
    detail:
      '100 supported transcription languages via faster-whisper (including English, Indonesian, Spanish, Japanese, and Arabic)',
  },
  {
    id: 'license-mit',
    kind: 'license',
    label: 'Open Source',
    code: 'MIT',
    detail: 'Permissive MIT License',
  },
]
