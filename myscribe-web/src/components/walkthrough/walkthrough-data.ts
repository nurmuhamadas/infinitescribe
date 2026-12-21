export type WalkthroughStageId = 'upload' | 'transcribe' | 'review' | 'export'

export type ExportFormat = 'srt' | 'csv' | 'txt'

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

export interface ResegmentOptions {
  maxWords: number
  maxDuration: number
  maxChars: number
  sentenceAware: boolean
}

export interface ExportPassage {
  startSeconds: number
  endSeconds: number
  text: string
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
      'MyScribe runs faster-whisper locally on CUDA GPU or CPU with zero external uploads, pushing live progress percentages over Server-Sent Events as Segments are generated.',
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
  language: 'English (en)',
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

function formatFullTime(seconds: number, decimalSeparator: ',' | '.'): string {
  const clamped = Math.max(0, seconds)
  const totalMs = Math.round(clamped * 1000)
  const ms = totalMs % 1000
  const totalSeconds = Math.floor(totalMs / 1000)
  const secs = totalSeconds % 60
  const totalMins = Math.floor(totalSeconds / 60)
  const mins = totalMins % 60
  const hours = Math.floor(totalMins / 60)
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}${decimalSeparator}${String(ms).padStart(3, '0')}`
}

interface TimedWord {
  word: string
  start: number
  end: number
}

function segmentToTimedWords(segment: MockSegment): TimedWord[] {
  const words = segment.text.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return []
  const totalChars = words.reduce((acc, w) => acc + w.length, 0) || 1
  const duration = Math.max(0.1, segment.endSeconds - segment.startSeconds)

  let cursor = segment.startSeconds
  return words.map((word, index) => {
    const share = (word.length / totalChars) * duration
    const start = cursor
    const end = index === words.length - 1 ? segment.endSeconds : cursor + share
    cursor = end
    return { word, start, end }
  })
}

const SENTENCE_END_RE = /[.!?]["')\]\u201d\u2019]*$/

export function resegmentTranscript(
  segments: readonly MockSegment[],
  options: ResegmentOptions,
): ExportPassage[] {
  const maxWords = Math.max(1, Math.floor(options.maxWords))
  const maxChars = Math.max(1, Math.floor(options.maxChars))
  const maxDuration = Math.max(0.5, options.maxDuration)

  const timedWords = segments.flatMap(segmentToTimedWords)
  if (timedWords.length === 0) return []

  const passages: ExportPassage[] = []
  let currentWords: TimedWord[] = []
  let currentLength = 0

  const flush = () => {
    if (currentWords.length === 0) return
    passages.push({
      startSeconds: currentWords[0].start,
      endSeconds: currentWords[currentWords.length - 1].end,
      text: currentWords.map((w) => w.word).join(' '),
    })
    currentWords = []
    currentLength = 0
  }

  for (const item of timedWords) {
    if (currentWords.length > 0) {
      const nextWordCount = currentWords.length + 1
      const nextCharCount = currentLength + 1 + item.word.length
      const nextDuration = item.end - currentWords[0].start

      if (
        nextWordCount > maxWords ||
        nextCharCount > maxChars ||
        nextDuration > maxDuration
      ) {
        flush()
      }
    }

    currentWords.push(item)
    currentLength =
      currentLength === 0
        ? item.word.length
        : currentLength + 1 + item.word.length

    if (options.sentenceAware && SENTENCE_END_RE.test(item.word)) {
      flush()
    }
  }

  flush()
  return passages
}

export function formatExportPreview(
  passages: readonly ExportPassage[],
  format: ExportFormat,
): string {
  if (format === 'srt') {
    return passages
      .map(
        (passage, index) =>
          `${index + 1}\n${formatFullTime(passage.startSeconds, ',')} --> ${formatFullTime(passage.endSeconds, ',')}\n${passage.text}`,
      )
      .join('\n\n')
  }

  if (format === 'csv') {
    const rows = passages.map((passage) => {
      const escaped =
        passage.text.includes(',') || passage.text.includes('"')
          ? `"${passage.text.replaceAll('"', '""')}"`
          : passage.text
      return `${formatFullTime(passage.startSeconds, '.')},${formatFullTime(passage.endSeconds, '.')},${escaped}`
    })
    return ['start,end,text', ...rows].join('\n')
  }

  return passages.map((passage) => passage.text).join('\n')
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
