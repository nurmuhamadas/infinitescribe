import { useMutation, useQueryClient } from '@tanstack/react-query'

import {
  systemCapabilitiesQueryKey,
  type TranscriptionModel,
} from '@/features/files'
import { ApiError } from '@/lib/http-client'
import { resolveApiErrorMessage } from '@/utils/api-error'

import {
  cancelModelDownload,
  deleteModel,
  startModelDownload,
} from '../api/model-downloads'
import {
  clearDeletedModelInCache,
  patchModelCapabilityInCache,
} from './use-model-download-events'

export function getModelActionErrorMessage(
  error: unknown,
  fallback: string,
): string {
  if (error instanceof ApiError) {
    const resolved = resolveApiErrorMessage(error.body)
    if (resolved !== null) {
      return resolved
    }
  }
  if (error instanceof Error && error.message.trim() !== '') {
    return error.message
  }
  return fallback
}

export function useStartModelDownload() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (model: TranscriptionModel) => startModelDownload(model),
    onSuccess: (event) => {
      patchModelCapabilityInCache(queryClient, event)
    },
  })
}

export function useCancelModelDownload() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => cancelModelDownload(),
    onSuccess: (event) => {
      patchModelCapabilityInCache(queryClient, event)
    },
  })
}

export function useDeleteModel() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (model: TranscriptionModel) => deleteModel(model),
    onSuccess: (_data, model) => {
      clearDeletedModelInCache(queryClient, model)
      void queryClient.invalidateQueries({
        queryKey: systemCapabilitiesQueryKey,
      })
    },
  })
}
