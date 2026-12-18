import { useMutation, useQueryClient } from '@tanstack/react-query'

import { uploadFile, type UploadFilePayload } from '../api/upload-file'
import { filesQueryKey } from './use-files'

export type UploadFileInput = Omit<UploadFilePayload, 'folderId'>

export function useUploadFile(
  projectId: string,
  folderId: string | null,
  onUploaded?: () => Promise<void> | void,
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UploadFileInput) =>
      uploadFile(projectId, {
        ...input,
        folderId,
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: filesQueryKey(projectId, folderId),
        }),
        onUploaded?.(),
      ])
    },
  })
}
