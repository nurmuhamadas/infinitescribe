import { type QueryClient, useQuery } from '@tanstack/react-query'

import { fetchFiles } from '../api/fetch-files'
import type { ProjectFile } from '../types/file'

export const projectFilesQueryKeyPrefix = (projectId: string) =>
  ['files', projectId] as const

export const filesQueryKey = (projectId: string, folderId: string | null) =>
  [...projectFilesQueryKeyPrefix(projectId), folderId ?? 'root'] as const

export function patchProjectFileInCache(
  queryClient: QueryClient,
  projectId: string,
  fileId: string,
  updater: (file: ProjectFile) => ProjectFile,
): void {
  queryClient.setQueriesData<ProjectFile[]>(
    { queryKey: projectFilesQueryKeyPrefix(projectId) },
    (existing) => {
      if (!existing?.some((file) => file.id === fileId)) {
        return existing
      }

      return existing.map((file) => (file.id === fileId ? updater(file) : file))
    },
  )
}

export function useFiles(projectId: string, folderId: string | null) {
  return useQuery({
    queryKey: filesQueryKey(projectId, folderId),
    queryFn: () => fetchFiles(projectId, folderId),
  })
}
