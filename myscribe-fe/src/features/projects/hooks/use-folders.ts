import { useQuery } from '@tanstack/react-query'

import { fetchFolders } from '../api/fetch-folders'

export const foldersQueryKey = (projectId: string) =>
  ['folders', projectId] as const

export interface UseFoldersOptions {
  refetchOnMount?: boolean | 'always'
  retryOnMount?: boolean
}

export function useFolders(projectId: string, options?: UseFoldersOptions) {
  return useQuery({
    queryKey: foldersQueryKey(projectId),
    queryFn: () => fetchFolders(projectId),
    ...(options?.refetchOnMount !== undefined
      ? { refetchOnMount: options.refetchOnMount }
      : {}),
    ...(options?.retryOnMount !== undefined
      ? { retryOnMount: options.retryOnMount }
      : {}),
  })
}
