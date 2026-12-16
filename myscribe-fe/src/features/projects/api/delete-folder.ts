import { httpClient } from '@/lib/http-client'

export async function deleteFolder(
  projectId: string,
  folderId: string,
): Promise<void> {
  await httpClient.delete(`/projects/${projectId}/folders/${folderId}`)
}
