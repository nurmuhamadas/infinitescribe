import { useMutation, useQueryClient } from '@tanstack/react-query'

import { retryFile } from '../api/retry-file'
import { patchFileDetailInCache } from './use-file-detail'
import { patchProjectFileInCache } from './use-files'

export function useRetryFile(projectId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (fileId: string) => retryFile(projectId, fileId),
    onSuccess: (retriedFile) => {
      patchProjectFileInCache(
        queryClient,
        projectId,
        retriedFile.id,
        () => retriedFile,
      )
      patchFileDetailInCache(
        queryClient,
        projectId,
        retriedFile.id,
        (detail) => ({
          ...detail,
          ...retriedFile,
          segments: [],
        }),
      )
    },
  })
}
