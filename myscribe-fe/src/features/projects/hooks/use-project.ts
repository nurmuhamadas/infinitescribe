import { useQuery } from '@tanstack/react-query'

import { fetchProject } from '../api/fetch-project'

export const projectQueryKey = (projectId: string) =>
  ['projects', projectId] as const

export function useProject(projectId: string) {
  return useQuery({
    queryKey: projectQueryKey(projectId),
    queryFn: () => fetchProject(projectId),
  })
}
