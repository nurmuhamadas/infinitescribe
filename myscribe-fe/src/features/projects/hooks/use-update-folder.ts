import { useMutation, useQueryClient } from '@tanstack/react-query'

import { updateFolder, type UpdateFolderVariables } from '../api/update-folder'
import type { Folder } from '../types/folder'
import { foldersQueryKey } from './use-folders'

export function useUpdateFolder(projectId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (variables: UpdateFolderVariables) =>
      updateFolder(projectId, variables),
    onSuccess: async (updatedFolder) => {
      queryClient.setQueryData<Folder[]>(
        foldersQueryKey(projectId),
        (current) =>
          current?.map((folder) =>
            folder.id === updatedFolder.id ? updatedFolder : folder,
          ),
      )
      await queryClient.invalidateQueries({
        queryKey: foldersQueryKey(projectId),
      })
    },
  })
}
