import { useMutation, useQueryClient } from '@tanstack/react-query'

import { updateProject } from '../api/update-project'
import { projectQueryKey } from './use-project'
import { projectsQueryKey } from './use-projects'

export function useUpdateProject() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: updateProject,
    onSuccess: async (updatedProject) => {
      queryClient.setQueryData(
        projectQueryKey(updatedProject.id),
        updatedProject,
      )
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: projectsQueryKey }),
        queryClient.invalidateQueries({
          queryKey: projectQueryKey(updatedProject.id),
        }),
      ])
    },
  })
}
