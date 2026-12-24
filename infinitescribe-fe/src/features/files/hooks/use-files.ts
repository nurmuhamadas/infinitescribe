import { type QueryClient, useQuery } from '@tanstack/react-query'

import { fetchFiles } from '../api/fetch-files'
import type { ProjectFile } from '../types/file'

export const projectFilesQueryKeyPrefix = (projectId: string) =>
  ['files', projectId] as const

export const filesQueryKey = (
  projectId: string,
  folderId: string | null,
  searchQuery = '',
) => {
  const trimmedQuery = searchQuery.trim()
  return trimmedQuery !== ''
    ? ([
        ...projectFilesQueryKeyPrefix(projectId),
        folderId ?? 'root',
        'search',
        trimmedQuery,
      ] as const)
    : ([...projectFilesQueryKeyPrefix(projectId), folderId ?? 'root'] as const)
}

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

export interface UseFilesOptions {
  enabled?: boolean | undefined
  refetchOnMount?: boolean | undefined
  retryOnMount?: boolean | undefined
}

export function useFiles(
  projectId: string,
  folderId: string | null,
  searchQuery = '',
  options?: UseFilesOptions,
) {
  const trimmedQuery = searchQuery.trim()
  return useQuery({
    queryKey: filesQueryKey(projectId, folderId, trimmedQuery),
    queryFn: () => fetchFiles(projectId, folderId, trimmedQuery),
    ...(options?.enabled !== undefined ? { enabled: options.enabled } : {}),
    ...(options?.refetchOnMount !== undefined
      ? { refetchOnMount: options.refetchOnMount }
      : {}),
    ...(options?.retryOnMount !== undefined
      ? { retryOnMount: options.retryOnMount }
      : {}),
  })
}
