import { LANDING_COPY } from '../../lib/landing-copy.ts'
import type {
  BreakReason,
  ExportFormat,
  ResegmentOptions,
  TimedWord,
} from '../../lib/resegment.ts'

export const DEMO_FILE_STEM = 'interview-04'

/** Matches the export dialog defaults in InfiniteScribe. */
export const DEFAULT_DEMO_OPTIONS: ResegmentOptions = {
  maxWords: 8,
  maxDuration: 10,
  maxChars: 80,
  sentenceAware: true,
}

export interface NumericControl {
  key: 'maxWords' | 'maxDuration' | 'maxChars'
  param: string
  label: string
  reason: BreakReason
  min: number
  max: number
  step: number
  unit: string
}

export const NUMERIC_CONTROLS: readonly NumericControl[] = [
  {
    key: 'maxWords',
    param: 'max_words',
    label: 'Words per passage',
    reason: 'words',
    min: 1,
    max: 20,
    step: 1,
    unit: '',
  },
  {
    key: 'maxDuration',
    param: 'max_duration',
    label: 'Seconds per passage',
    reason: 'duration',
    min: 1,
    max: 20,
    step: 0.5,
    unit: ' s',
  },
  {
    key: 'maxChars',
    param: 'max_chars',
    label: 'Characters per passage',
    reason: 'chars',
    min: 12,
    max: 120,
    step: 1,
    unit: '',
  },
]

export const EXPORT_FORMATS: readonly { id: ExportFormat; label: string }[] = [
  { id: 'srt', label: 'SRT' },
  { id: 'csv', label: 'CSV' },
  { id: 'txt', label: 'TXT' },
]

export const BREAK_REASON_LABELS: Record<BreakReason, string> =
  LANDING_COPY.en.exportDemo.breakReasons

/** Word-level timestamps as faster-whisper stores them for an 18 s clip. */
export const SAMPLE_WORDS: readonly TimedWord[] =
  LANDING_COPY.en.exportDemo.sampleWords

export const SAMPLE_DURATION_SECONDS = 18.6

export const REFLOW_TRANSITION = {
  layout: { type: 'spring', stiffness: 520, damping: 42, mass: 0.6 },
} as const

export function formatShortTime(seconds: number): string {
  return `${seconds.toFixed(1)}s`
}

export function formatSplitCount(splits: number): string {
  if (splits === 0) return 'No splits'
  return `${splits} ${splits === 1 ? 'split' : 'splits'}`
}
