import { useMutation, useQueryClient } from '@tanstack/react-query'

import { updateSegment } from '../api/update-segment'
import { patchFileDetailInCache } from './use-file-detail'

export interface UpdateSegmentVariables {
  segmentId: string
  text: string
}

export function useUpdateSegment(projectId: string, fileId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ segmentId, text }: UpdateSegmentVariables) =>
      updateSegment(projectId, fileId, segmentId, text),
    onSuccess: (updatedSegment) => {
      patchFileDetailInCache(queryClient, projectId, fileId, (detail) => ({
        ...detail,
        segments: detail.segments.map((segment) =>
          segment.id === updatedSegment.id ? updatedSegment : segment,
        ),
      }))
    },
  })
}
