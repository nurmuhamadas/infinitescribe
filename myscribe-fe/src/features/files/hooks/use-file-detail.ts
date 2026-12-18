import { type QueryClient, useQuery } from '@tanstack/react-query'

import { fetchFileDetail } from '../api/fetch-file-detail'
import type { FileDetail } from '../types/file'

export const fileDetailQueryKeyPrefix = (projectId: string) =>
  ['file-detail', projectId] as const

export const fileDetailQueryKey = (projectId: string, fileId: string) =>
  [...fileDetailQueryKeyPrefix(projectId), fileId] as const

export function patchFileDetailInCache(
  queryClient: QueryClient,
  projectId: string,
  fileId: string,
  updater: (detail: FileDetail) => FileDetail,
): void {
  queryClient.setQueryData<FileDetail>(
    fileDetailQueryKey(projectId, fileId),
    (existing) => (existing !== undefined ? updater(existing) : existing),
  )
}

export interface UseFileDetailOptions {
  enabled?: boolean | undefined
  refetchOnMount?: boolean | undefined
  retryOnMount?: boolean | undefined
}

export function useFileDetail(
  projectId: string,
  fileId: string,
  options?: UseFileDetailOptions,
) {
  return useQuery({
    queryKey: fileDetailQueryKey(projectId, fileId),
    queryFn: () => fetchFileDetail(projectId, fileId),
    ...(options?.enabled !== undefined ? { enabled: options.enabled } : {}),
    ...(options?.refetchOnMount !== undefined
      ? { refetchOnMount: options.refetchOnMount }
      : {}),
    ...(options?.retryOnMount !== undefined
      ? { retryOnMount: options.retryOnMount }
      : {}),
  })
}
