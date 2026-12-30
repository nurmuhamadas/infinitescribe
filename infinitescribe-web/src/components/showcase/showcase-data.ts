import {
  LANDING_COPY,
  type CopyReviewSegment,
  type CopyTreeNode,
} from '../../lib/landing-copy.ts'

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

export type TreeNode = CopyTreeNode

/** A Project's contents, flattened in display order. Depth 0 is the root. */
export const SAMPLE_PROJECT = {
  name: LANDING_COPY.en.showcase.organize.projectName,
  nodes: LANDING_COPY.en.showcase.organize.nodes,
}

export const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const
export type PlaybackSpeed = (typeof PLAYBACK_SPEEDS)[number]

export type ReviewSegment = CopyReviewSegment

export const REVIEW_DURATION_SECONDS = 18.6

export const REVIEW_SEGMENTS: readonly ReviewSegment[] =
  LANDING_COPY.en.showcase.review.segments

export function formatClock(seconds: number): string {
  const whole = Math.floor(Math.max(0, seconds))
  return `${String(Math.floor(whole / 60)).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`
}

export function formatSpeed(speed: number): string {
  return `${speed}×`
}
