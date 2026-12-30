import {
  LANDING_COPY,
  type CopyMockSegment,
  type CopyWalkthroughStage,
} from '../../lib/landing-copy.ts'
import {
  resegmentWords,
  type ExportFormat,
  type Passage,
  type ResegmentOptions,
  type TimedWord,
} from '../../lib/resegment.ts'

export type { ExportFormat, ResegmentOptions }

export type WalkthroughStageId = CopyWalkthroughStage['id']
export type WalkthroughStage = CopyWalkthroughStage
export type MockSegment = CopyMockSegment

export const WALKTHROUGH_STAGES: readonly WalkthroughStage[] =
  LANDING_COPY.en.walkthrough.stages

export const MOCK_FILE = LANDING_COPY.en.walkthrough.mockFile

export const INITIAL_MOCK_SEGMENTS: readonly MockSegment[] =
  LANDING_COPY.en.walkthrough.initialSegments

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

export function getWalkthroughStageIndex(progress: number): number {
  if (Number.isNaN(progress)) {
    return 0
  }
  const stageCount = WALKTHROUGH_STAGES.length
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
