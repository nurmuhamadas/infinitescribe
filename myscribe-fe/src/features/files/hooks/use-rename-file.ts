import { useMutation, useQueryClient } from '@tanstack/react-query'

import { renameFile } from '../api/rename-file'
import { patchFileDetailInCache } from './use-file-detail'
import { filesQueryKey } from './use-files'

export interface RenameFileVariables {
  fileId: string
  name: string
}

export function useRenameFile(projectId: string, folderId: string | null) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ fileId, name }: RenameFileVariables) =>
      renameFile(projectId, fileId, name),
    onSuccess: async (updatedFile) => {
      patchFileDetailInCache(
        queryClient,
        projectId,
        updatedFile.id,
        (detail) => ({
          ...detail,
          ...updatedFile,
        }),
      )
      await queryClient.invalidateQueries({
        queryKey: filesQueryKey(projectId, folderId),
      })
    },
  })
}
