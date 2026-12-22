export interface TranscriptionModelSpec {
  id: string
  /** Approximate parameter count in millions (OpenAI Whisper model card). */
  paramsMillions: number
  tradeoff: string
}

export const TRANSCRIPTION_MODELS: readonly TranscriptionModelSpec[] = [
  { id: 'tiny', paramsMillions: 39, tradeoff: 'Fastest, for quick checks' },
  { id: 'base', paramsMillions: 74, tradeoff: 'Light, a little sharper' },
  { id: 'small', paramsMillions: 244, tradeoff: 'Balanced for everyday use' },
  { id: 'medium', paramsMillions: 769, tradeoff: 'More accurate, more memory' },
  {
    id: 'large-v3',
    paramsMillions: 1550,
    tradeoff: 'Most accurate, best on a GPU',
  },
  {
    id: 'large-v3-turbo',
    paramsMillions: 809,
    tradeoff: 'Close to large-v3, much faster',
  },
]

export const MAX_MODEL_PARAMS = Math.max(
  ...TRANSCRIPTION_MODELS.map((model) => model.paramsMillions),
)

export type TreeNode =
  | { kind: 'folder'; name: string; depth: number }
  | {
      kind: 'file'
      name: string
      depth: number
      size: string
      media: 'audio' | 'video'
    }

/** A Project's contents, flattened in display order. Depth 0 is the root. */
export const SAMPLE_PROJECT = {
  name: 'Product Interviews',
  nodes: [
    { kind: 'folder', name: 'Q4 Research', depth: 1 },
    { kind: 'folder', name: 'Customer Calls', depth: 2 },
    {
      kind: 'file',
      name: 'interview-04.m4a',
      depth: 3,
      size: '18.4 MB',
      media: 'audio',
    },
    {
      kind: 'file',
      name: 'interview-05.m4a',
      depth: 3,
      size: '22.1 MB',
      media: 'audio',
    },
    { kind: 'folder', name: 'Raw Audio', depth: 3 },
    {
      kind: 'file',
      name: 'interview-04-backup.wav',
      depth: 4,
      size: '312 MB',
      media: 'audio',
    },
    {
      kind: 'file',
      name: 'onboarding-walkthrough.mp4',
      depth: 2,
      size: '486 MB',
      media: 'video',
    },
    {
      kind: 'file',
      name: 'kickoff-notes.mp3',
      depth: 1,
      size: '9.7 MB',
      media: 'audio',
    },
  ] satisfies TreeNode[] as readonly TreeNode[],
}

export const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const
export type PlaybackSpeed = (typeof PLAYBACK_SPEEDS)[number]

export interface ReviewSegment {
  id: string
  start: number
  end: number
  text: string
  isEdited: boolean
}

export const REVIEW_DURATION_SECONDS = 18.6

export const REVIEW_SEGMENTS: readonly ReviewSegment[] = [
  {
    id: 'r1',
    start: 0.4,
    end: 4.8,
    text: 'Client audio cannot leave our network, so we run everything locally.',
    isEdited: false,
  },
  {
    id: 'r2',
    start: 5.1,
    end: 9.6,
    text: 'The new pricing page tested better with the agency group.',
    isEdited: true,
  },
  {
    id: 'r3',
    start: 10.0,
    end: 14.3,
    text: 'We should ship the export templates before the March release.',
    isEdited: false,
  },
  {
    id: 'r4',
    start: 14.7,
    end: 18.6,
    text: 'Send me the subtitles once the names are fixed.',
    isEdited: false,
  },
]

export function formatClock(seconds: number): string {
  const whole = Math.floor(Math.max(0, seconds))
  return `${String(Math.floor(whole / 60)).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`
}

export function formatSpeed(speed: number): string {
  return `${speed}×`
}
