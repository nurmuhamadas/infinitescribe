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
      await queryClient.invalidateQueries({ queryKey: projectsQueryKey })
    },
  })
}
