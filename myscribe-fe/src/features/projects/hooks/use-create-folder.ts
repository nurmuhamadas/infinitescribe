import { useMutation, useQueryClient } from '@tanstack/react-query'

import {
  createFolder,
  type CreateFolderRequestPayload,
} from '../api/create-folder'
import { foldersQueryKey } from './use-folders'
import { projectsQueryKey } from './use-projects'

export function useCreateFolder(projectId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: CreateFolderRequestPayload) =>
      createFolder(projectId, payload),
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
