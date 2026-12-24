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

export const BREAK_REASON_LABELS: Record<BreakReason, string> = {
  sentence: 'Sentence end',
  words: 'Word limit',
  duration: 'Time limit',
  chars: 'Character limit',
  end: 'End of Transcript',
}

/** Word-level timestamps as faster-whisper stores them for an 18 s clip. */
export const SAMPLE_WORDS: readonly TimedWord[] = (
  [
    ['Every', 0.32, 0.66],
    ['interview', 0.7, 1.25],
    ['we', 1.28, 1.49],
    ['record', 1.54, 1.9],
    ['stays', 1.96, 2.27],
    ['on', 2.33, 2.5],
    ['our', 2.56, 2.84],
    ['laptop.', 2.9, 3.38],
    ['InfiniteScribe', 4.39, 4.89],
    ['transcribes', 4.94, 5.62],
    ['it', 5.65, 5.89],
    ['overnight', 5.94, 6.45],
    ['with', 6.49, 6.77],
    ['large-v3-turbo,', 6.85, 7.61],
    ['and', 7.95, 8.22],
    ['by', 8.27, 8.48],
    ['morning', 8.51, 8.92],
    ['every', 8.96, 9.33],
    ['word', 9.39, 9.67],
    ['has', 9.74, 9.99],
    ['its', 10.04, 10.32],
    ['own', 10.39, 10.63],
    ['timestamp.', 10.69, 11.24],
    ['We', 11.94, 12.17],
    ['tighten', 12.22, 12.7],
    ['the', 12.74, 12.98],
    ['subtitles', 13.06, 13.57],
    ['to', 13.63, 13.8],
    ['forty-two', 13.87, 14.43],
    ['characters,', 14.49, 15.11],
    ['then', 15.44, 15.76],
    ['hand', 15.83, 16.13],
    ['the', 16.19, 16.47],
    ['SRT', 16.56, 16.81],
    ['straight', 16.88, 17.34],
    ['to', 17.41, 17.63],
    ['our', 17.72, 18.0],
    ['editor.', 18.05, 18.44],
  ] as const
).map(([text, start, end]) => ({ text, start, end }))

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
