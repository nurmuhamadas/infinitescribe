import { useMutation } from '@tanstack/react-query'

import { exportTranscript, triggerBlobDownload } from '../api/export-transcript'
import type { ExportTranscriptPayload } from '../schemas/export-transcript'

export interface ExportTranscriptVariables {
  fileId: string
  fileName: string
  payload: ExportTranscriptPayload
}

export function useExportTranscript(projectId: string) {
  return useMutation({
    mutationFn: async ({
      fileId,
      fileName,
      payload,
    }: ExportTranscriptVariables) => {
      const result = await exportTranscript(
        projectId,
        fileId,
        payload,
        fileName,
      )
      triggerBlobDownload(result.blob, result.filename)
      return result
    },
  })
}
