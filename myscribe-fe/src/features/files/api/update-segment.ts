import { httpClient } from '@/lib/http-client'

import type { TranscriptSegment } from '../types/file'

export function updateSegment(
  projectId: string,
  fileId: string,
  segmentId: string,
  text: string,
): Promise<TranscriptSegment> {
  return httpClient.patch<TranscriptSegment>(
    `/projects/${projectId}/files/${fileId}/segments/${segmentId}`,
    { text },
  )
}
