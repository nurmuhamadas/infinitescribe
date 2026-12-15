import { httpClient } from '@/lib/http-client'

import type { Folder } from '../types/folder'

export interface CreateFolderRequestPayload {
  name: string
  parent_id: string | null
}

export async function createFolder(
  projectId: string,
  payload: CreateFolderRequestPayload,
): Promise<Folder> {
  return httpClient.post<Folder>(`/projects/${projectId}/folders`, payload)
}
