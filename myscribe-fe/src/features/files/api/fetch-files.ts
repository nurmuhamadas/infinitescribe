import { httpClient } from '@/lib/http-client'

import type { ProjectFile } from '../types/file'

export function fetchFiles(
  projectId: string,
  folderId: string | null,
  searchQuery = '',
): Promise<ProjectFile[]> {
  const trimmedQuery = searchQuery.trim()
  const searchParams: { folder_id?: string; q?: string } = {}
  if (folderId !== null) {
    searchParams.folder_id = folderId
  }
  if (trimmedQuery !== '') {
    searchParams.q = trimmedQuery
  }
  const hasParams = Object.keys(searchParams).length > 0

  return httpClient.get<ProjectFile[]>(
    `/projects/${projectId}/files`,
    hasParams ? { searchParams } : undefined,
  )
}
