import { useMutation, useQueryClient } from '@tanstack/react-query'

import { deleteProject } from '../api/delete-project'
import { projectQueryKey } from './use-project'
import { projectsQueryKey } from './use-projects'

export function useDeleteProject() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deleteProject,
    onSuccess: async (_, projectId) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: projectsQueryKey }),
        queryClient.invalidateQueries({ queryKey: projectQueryKey(projectId) }),
      ])
    },
  })
}
