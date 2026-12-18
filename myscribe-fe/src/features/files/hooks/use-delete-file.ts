import { useMutation, useQueryClient } from '@tanstack/react-query'

import { deleteFile } from '../api/delete-file'
import { fileDetailQueryKey } from './use-file-detail'
import { filesQueryKey } from './use-files'

export function useDeleteFile(
  projectId: string,
  folderId: string | null,
  onDeleted?: () => Promise<void> | void,
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (fileId: string) => deleteFile(projectId, fileId),
    onSuccess: async (_data, fileId) => {
      queryClient.removeQueries({
        queryKey: fileDetailQueryKey(projectId, fileId),
      })
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: filesQueryKey(projectId, folderId),
        }),
        onDeleted?.(),
      ])
    },
  })
}
