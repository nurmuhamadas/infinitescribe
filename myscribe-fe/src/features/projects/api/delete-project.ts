import { httpClient } from '@/lib/http-client'

export async function deleteProject(projectId: string): Promise<void> {
  await httpClient.delete(`/projects/${projectId}`)
}
