import { httpClient } from '@/lib/http-client'

import type { Folder } from '../types/folder'

export async function fetchFolders(projectId: string): Promise<Folder[]> {
  return httpClient.get<Folder[]>(`/projects/${projectId}/folders`)
}
