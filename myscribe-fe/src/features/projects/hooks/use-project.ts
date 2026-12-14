import { useQuery } from '@tanstack/react-query'

import { fetchProject } from '../api/fetch-project'

export function useProject(projectId: string) {
  return useQuery({
    queryKey: ['projects', projectId],
    queryFn: () => fetchProject(projectId),
  })
}
