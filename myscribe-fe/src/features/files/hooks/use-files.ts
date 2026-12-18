import { useQuery } from '@tanstack/react-query'

import { fetchFiles } from '../api/fetch-files'

export const filesQueryKey = (projectId: string, folderId: string | null) =>
  ['files', projectId, folderId ?? 'root'] as const

export function useFiles(projectId: string, folderId: string | null) {
  return useQuery({
    queryKey: filesQueryKey(projectId, folderId),
    queryFn: () => fetchFiles(projectId, folderId),
  })
}
