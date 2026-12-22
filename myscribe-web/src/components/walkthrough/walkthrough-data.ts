import {
  resegmentWords,
  type ExportFormat,
  type Passage,
  type ResegmentOptions,
  type TimedWord,
} from '../../lib/resegment.ts'

export type { ExportFormat, ResegmentOptions }

export type WalkthroughStageId = 'upload' | 'transcribe' | 'review' | 'export'

export interface WalkthroughStage {
  id: WalkthroughStageId
  step: number
  shortLabel: string
  title: string
  description: string
  docHref: string
  docLabel: string
}

export interface MockSegment {
  id: string
  startSeconds: number
  endSeconds: number
  text: string
  isEdited: boolean
}

export const WALKTHROUGH_STAGES: readonly WalkthroughStage[] = [
  {
    id: 'upload',
    step: 1,
    shortLabel: 'Upload',
    title: 'Upload a File into a Project and Folder',
    description:
      'Drop an audio or video File or record directly in the browser, pick a local Transcription Model and language, and keep everything organized up to 3 Folder levels deep.',
    docHref: '/docs/guides/projects-and-folders/',
    docLabel: 'Projects & Folders guide',
  },
  {
    id: 'transcribe',
    step: 2,
    shortLabel: 'Transcribe',
    title: 'Watch offline transcription stream in real time',
    description:
      'MyScribe runs faster-whisper locally on CUDA GPU or CPU with zero external uploads, pushing live status and progress over Server-Sent Events until the Transcript is saved.',
    docHref: '/docs/guides/transcription-models-and-languages/',
    docLabel: 'Transcription Models guide',
  },
  {
    id: 'review',
    step: 3,
    shortLabel: 'Review & edit',
    title: 'Seek synchronized playback and edit Segments inline',
    description:
      'Click any Segment to jump the audio player straight to its timestamp, adjust playback speed from 0.5× to 2×, and fix wording inline without leaving the Transcript.',
    docHref: '/docs/guides/reviewing-and-editing-transcripts/',
    docLabel: 'Reviewing & Editing guide',
  },
  {
    id: 'export',
    step: 4,
    shortLabel: 'Export',
    title: 'Re-segment on the fly and export clean deliverables',
    description:
      'Tune word, character, duration, and sentence boundaries using stored word-level timestamps, then export SRT, CSV, TXT, or a multi-format .zip archive.',
    docHref: '/docs/guides/export-and-resegmentation/',
    docLabel: 'Export & Re-segmentation guide',
  },
] as const

export const MOCK_FILE = {
  projectName: 'Product Interviews',
  folderPath: ['Q4 Research', 'Customer Calls'],
  fileName: 'interview-04.m4a',
  fileStem: 'interview-04',
  sizeLabel: '18.4 MB',
  durationSeconds: 18.6,
  model: 'large-v3-turbo',
} as const

export const INITIAL_MOCK_SEGMENTS: readonly MockSegment[] = [
  {
    id: 'seg-1',
    startSeconds: 0.4,
    endSeconds: 4.8,
    text: 'We moved our user interviews to MyScribe because client audio cannot leave our network.',
    isEdited: false,
  },
  {
    id: 'seg-2',
    startSeconds: 5.1,
    endSeconds: 9.6,
    text: 'Uploading a forty-minute recording into a Project Folder takes a few seconds.',
    isEdited: false,
  },
  {
    id: 'seg-3',
    startSeconds: 10.0,
    endSeconds: 14.3,
    text: 'Clicking a Segment jumps right to the quote so we can fix product names inline.',
    isEdited: false,
  },
  {
    id: 'seg-4',
    startSeconds: 14.7,
    endSeconds: 18.6,
    text: 'Then we export SRT subtitles and plain text notes in one click.',
    isEdited: false,
  },
]

export const DEFAULT_RESEGMENT_OPTIONS: ResegmentOptions = {
  maxWords: 8,
  maxDuration: 10,
  maxChars: 80,
  sentenceAware: true,
}

export function formatPlayerTime(seconds: number): string {
  const clamped = Math.max(0, seconds)
  const mins = Math.floor(clamped / 60)
  const secs = Math.floor(clamped % 60)
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function formatSegmentTime(seconds: number): string {
  const totalTenths = Math.round(Math.max(0, seconds) * 10)
  const tenths = totalTenths % 10
  const totalSeconds = Math.floor(totalTenths / 10)
  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`
}

/**
 * Spread a Segment's words across its time range proportionally by character
 * length, as the backend does for edited Segments.
 */
function segmentToTimedWords(segment: MockSegment): TimedWord[] {
  const tokens = segment.text.split(/\s+/).filter(Boolean)
  const weights = tokens.map((token) => Math.max(1, token.length))
  const totalWeight = weights.reduce((acc, weight) => acc + weight, 0)
  const duration = Math.max(0, segment.endSeconds - segment.startSeconds)

  let cumulative = 0
  return tokens.map((text, index) => {
    const start = segment.startSeconds + duration * (cumulative / totalWeight)
    cumulative += weights[index]
    const end =
      index === tokens.length - 1
        ? segment.endSeconds
        : segment.startSeconds + duration * (cumulative / totalWeight)
    return { text, start, end }
  })
}

export function resegmentTranscript(
  segments: readonly MockSegment[],
  options: ResegmentOptions,
): Passage[] {
  return resegmentWords(segments.flatMap(segmentToTimedWords), options)
}

export function getWalkthroughStageIndex(
  progress: number,
  stageCount: number = WALKTHROUGH_STAGES.length,
): number {
  if (stageCount <= 0 || Number.isNaN(progress)) {
    return 0
  }
  return Math.min(
    stageCount - 1,
    Math.max(0, Math.floor(progress * stageCount)),
  )
}

export function getExportDownloadFilename(
  fileStem: string,
  formats: readonly ExportFormat[],
): string {
  if (formats.length === 1) {
    return `${fileStem}.${formats[0]}`
  }
  return `${fileStem}-transcript.zip`
}
