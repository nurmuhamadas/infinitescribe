import { useQuery } from '@tanstack/react-query'

import { fetchFolders } from '../api/fetch-folders'

export const foldersQueryKey = (projectId: string) =>
  ['projects', projectId, 'folders'] as const

export function useFolders(projectId: string) {
  return useQuery({
    queryKey: foldersQueryKey(projectId),
    queryFn: () => fetchFolders(projectId),
  })
}
