import { useQuery } from '@tanstack/react-query'

import { fetchProjects, type FetchProjectsParams } from '../api/fetch-projects'

export const projectsQueryKey = ['projects'] as const

export function useProjects(params: FetchProjectsParams = {}) {
  return useQuery({
    queryKey: [...projectsQueryKey, params] as const,
    queryFn: () => fetchProjects(params),
  })
}
