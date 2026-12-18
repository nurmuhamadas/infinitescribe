import { useMutation, useQueryClient } from '@tanstack/react-query'

import { deleteFile } from '../api/delete-file'
import { filesQueryKey } from './use-files'

export function useDeleteFile(
  projectId: string,
  folderId: string | null,
  onDeleted?: () => Promise<void> | void,
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (fileId: string) => deleteFile(projectId, fileId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: filesQueryKey(projectId, folderId),
        }),
        onDeleted?.(),
      ])
    },
  })
}
