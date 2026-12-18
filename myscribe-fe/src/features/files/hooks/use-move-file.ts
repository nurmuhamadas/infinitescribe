import { useMutation, useQueryClient } from '@tanstack/react-query'

import { moveFile, type MoveFileInput } from '../api/move-file'
import { projectFilesQueryKeyPrefix } from './use-files'

export function useMoveFile(projectId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: MoveFileInput) => moveFile(projectId, input),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: projectFilesQueryKeyPrefix(projectId),
      }),
  })
}
