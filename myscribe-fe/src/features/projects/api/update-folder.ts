import { httpClient } from '@/lib/http-client'

import type { Folder } from '../types/folder'

export interface UpdateFolderVariables {
  folderId: string
  name?: string
  parentId?: string | null
}

export async function updateFolder(
  projectId: string,
  { folderId, name, parentId }: UpdateFolderVariables,
): Promise<Folder> {
  const payload: { name?: string; parent_id?: string | null } = {}
  if (name !== undefined) {
    payload.name = name
  }
  if (parentId !== undefined) {
    payload.parent_id = parentId
  }

  return httpClient.patch<Folder>(
    `/projects/${projectId}/folders/${folderId}`,
    payload,
  )
}
