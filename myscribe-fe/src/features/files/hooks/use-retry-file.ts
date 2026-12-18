import { useMutation, useQueryClient } from '@tanstack/react-query'

import { retryFile } from '../api/retry-file'
import type { ProjectFile } from '../types/file'

export function useRetryFile(projectId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (fileId: string) => retryFile(projectId, fileId),
    onSuccess: (retriedFile) => {
      queryClient.setQueriesData<ProjectFile[]>(
        { queryKey: ['files', projectId] },
        (existing) => {
          if (!existing?.some((file) => file.id === retriedFile.id)) {
            return existing
          }

          return existing.map((file) =>
            file.id === retriedFile.id ? retriedFile : file,
          )
        },
      )
    },
  })
}
