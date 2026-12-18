import { httpClient } from '@/lib/http-client'

import type { ProjectFile } from '../types/file'

export function retryFile(
  projectId: string,
  fileId: string,
): Promise<ProjectFile> {
  return httpClient.post<ProjectFile>(
    `/projects/${projectId}/files/${fileId}/retry`,
  )
}
