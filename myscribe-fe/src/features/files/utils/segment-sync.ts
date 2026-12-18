import type { TranscriptSegment } from '../types/file'

export function findActiveSegmentId(
  segments: readonly TranscriptSegment[],
  currentTimeSeconds: number,
): string | null {
  if (segments.length === 0 || !Number.isFinite(currentTimeSeconds)) {
    return null
  }

  for (let index = 0; index < segments.length; index += 1) {
    const segment = segments[index]
    if (segment === undefined) {
      continue
    }
    const isLast = index === segments.length - 1
    const withinEnd = isLast
      ? currentTimeSeconds <= segment.end_seconds
      : currentTimeSeconds < segment.end_seconds
    if (currentTimeSeconds >= segment.start_seconds && withinEnd) {
      return segment.id
    }
  }

  return null
}
