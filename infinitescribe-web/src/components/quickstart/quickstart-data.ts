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

export const LAUNCH_COMMAND = 'uvx --python 3.12 infinitescribe'

export const QUICKSTART_STEPS: readonly QuickstartStep[] = [
  {
    id: 'backend',
    stepNumber: '01',
    title: 'Launch InfiniteScribe with one command',
    description:
      'Start the server, initialize the embedded SQLite database automatically, and open the web interface in your browser.',
    command: LAUNCH_COMMAND,
    note: 'Requires uv (or Python 3.12). No PostgreSQL, Node.js, or separate ffmpeg install needed — media probing uses built-in PyAV.',
  },
  {
    id: 'model',
    stepNumber: '02',
    title: 'Download a Transcription Model in-app',
    description:
      'Open Settings in the web interface and click Download on any faster-whisper model. Once cached, transcription stays completely offline.',
    command: `http://127.0.0.1:8000/settings`,
    note: 'Supports tiny, base, small, medium, large-v3, and large-v3-turbo with live SSE progress and CUDA or CPU execution.',
  },
  {
    id: 'frontend',
    stepNumber: '03',
    title: 'Optional: run in a single Docker container',
    description:
      'Prefer containers? Clone the repo and start the bundled SPA + FastAPI container with persistent SQLite storage in /data.',
    command: `git clone https://github.com/nurmuhamadas/infinitescribe.git
cd infinitescribe
docker compose up -d --build`,
    note: 'Listens on http://localhost:8000 with a built-in /health check.',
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
    id: 'license-agpl',
    kind: 'license',
    label: 'Open Source',
    code: 'AGPL-3.0',
    detail: 'Copyleft AGPL-3.0-only License',
  },
]
