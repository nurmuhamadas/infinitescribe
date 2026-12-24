import { useMutation, useQueryClient } from '@tanstack/react-query'

import { deleteFolder } from '../api/delete-folder'
import { foldersQueryKey } from './use-folders'
import { projectsQueryKey } from './use-projects'

export function useDeleteFolder(projectId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (folderId: string) => deleteFolder(projectId, folderId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: foldersQueryKey(projectId),
        }),
        queryClient.invalidateQueries({ queryKey: projectsQueryKey }),
      ])
    },
  })
}
