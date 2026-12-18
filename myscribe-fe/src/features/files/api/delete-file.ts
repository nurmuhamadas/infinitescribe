import { httpClient } from '@/lib/http-client'

export function deleteFile(projectId: string, fileId: string): Promise<void> {
  return httpClient.delete(`/projects/${projectId}/files/${fileId}`)
}
