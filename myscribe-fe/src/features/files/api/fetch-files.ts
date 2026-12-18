import { httpClient } from '@/lib/http-client'

import type { ProjectFile } from '../types/file'

export function fetchFiles(
  projectId: string,
  folderId: string | null,
): Promise<ProjectFile[]> {
  return httpClient.get<ProjectFile[]>(
    `/projects/${projectId}/files`,
    folderId !== null ? { searchParams: { folder_id: folderId } } : undefined,
  )
}
