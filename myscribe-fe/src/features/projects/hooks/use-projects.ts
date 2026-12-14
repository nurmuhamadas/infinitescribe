import { useQuery } from '@tanstack/react-query'

import { fetchProjects } from '../api/fetch-projects'

const projectsQueryKey = ['projects'] as const

export function useProjects() {
  return useQuery({
    queryKey: projectsQueryKey,
    queryFn: fetchProjects,
  })
}
