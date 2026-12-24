import { httpClient } from '@/lib/http-client'

import type { ProjectFile } from '../types/file'

export interface MoveFileInput {
  fileId: string
  folderId: string | null
}

export function moveFile(
  projectId: string,
  { fileId, folderId }: MoveFileInput,
): Promise<ProjectFile> {
  return httpClient.patch<ProjectFile>(
    `/projects/${projectId}/files/${fileId}`,
    { folder_id: folderId },
  )
}
