import { httpClient } from '@/lib/http-client'

import type { Folder } from '../types/folder'

export interface UpdateFolderVariables {
  folderId: string
  name: string
}

export async function updateFolder(
  projectId: string,
  { folderId, name }: UpdateFolderVariables,
): Promise<Folder> {
  return httpClient.patch<Folder>(
    `/projects/${projectId}/folders/${folderId}`,
    {
      name,
    },
  )
}
