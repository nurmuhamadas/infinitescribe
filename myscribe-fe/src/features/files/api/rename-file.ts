import { httpClient } from '@/lib/http-client'

import type { ProjectFile } from '../types/file'

export function renameFile(
  projectId: string,
  fileId: string,
  name: string,
): Promise<ProjectFile> {
  return httpClient.patch<ProjectFile>(
    `/projects/${projectId}/files/${fileId}`,
    { name },
  )
}
