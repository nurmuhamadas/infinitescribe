import { useMutation, useQueryClient } from '@tanstack/react-query'

import { updateFolder, type UpdateFolderVariables } from '../api/update-folder'
import type { Folder } from '../types/folder'
import { foldersQueryKey } from './use-folders'

export function useUpdateFolder(projectId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (variables: UpdateFolderVariables) =>
      updateFolder(projectId, variables),
    onMutate: async (variables) => {
      await queryClient.cancelQueries({ queryKey: foldersQueryKey(projectId) })
      const previousFolders = queryClient.getQueryData<Folder[]>(
        foldersQueryKey(projectId),
      )

      queryClient.setQueryData<Folder[]>(
        foldersQueryKey(projectId),
        (current) =>
          current?.map((folder) => {
            if (folder.id !== variables.folderId) {
              return folder
            }
            return {
              ...folder,
              ...(variables.name !== undefined ? { name: variables.name } : {}),
              ...(variables.parentId !== undefined
                ? { parent_id: variables.parentId }
                : {}),
            }
          }),
      )

      return { previousFolders }
    },
    onError: (_error, _variables, context) => {
      if (context?.previousFolders !== undefined) {
        queryClient.setQueryData<Folder[]>(
          foldersQueryKey(projectId),
          context.previousFolders,
        )
      }
    },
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
