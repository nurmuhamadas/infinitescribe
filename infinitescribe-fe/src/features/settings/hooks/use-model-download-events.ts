import { useEffect } from 'react'
import { type QueryClient, useQueryClient } from '@tanstack/react-query'

import {
  type ModelDownloadEvent,
  type SystemCapabilities,
  systemCapabilitiesQueryKey,
  TRANSCRIPTION_MODELS,
  type TranscriptionModel,
} from '@/features/files'

import { getModelEventsUrl } from '../api/model-downloads'

const VALID_MODELS = new Set<string>(TRANSCRIPTION_MODELS)
const VALID_STATUSES = new Set([
  'idle',
  'downloading',
  'completed',
  'cancelled',
  'failed',
])
const INITIAL_RECONNECT_DELAY_MS = 1_000
const MAX_RECONNECT_DELAY_MS = 10_000

function isModelDownloadEvent(value: unknown): value is ModelDownloadEvent {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  const candidate = value as Record<string, unknown>
  const model = candidate['model']
  const status = candidate['status']
  const totalBytes = candidate['total_bytes']
  const errorMessage = candidate['error_message']
  const errorCode = candidate['error_code']
  const errorParams = candidate['error_params']
  return (
    typeof model === 'string' &&
    VALID_MODELS.has(model) &&
    typeof status === 'string' &&
    VALID_STATUSES.has(status) &&
    typeof candidate['downloaded_bytes'] === 'number' &&
    (totalBytes === null ||
      totalBytes === undefined ||
      typeof totalBytes === 'number') &&
    typeof candidate['progress_percent'] === 'number' &&
    (errorMessage === null ||
      errorMessage === undefined ||
      typeof errorMessage === 'string') &&
    (errorCode === null ||
      errorCode === undefined ||
      typeof errorCode === 'string') &&
    (errorParams === null ||
      errorParams === undefined ||
      (typeof errorParams === 'object' && !Array.isArray(errorParams)))
  )
}

export function patchModelCapabilityInCache(
  queryClient: QueryClient,
  event: ModelDownloadEvent,
): void {
  queryClient.setQueryData<SystemCapabilities>(
    systemCapabilitiesQueryKey,
    (current) => {
      if (!current) {
        return current
      }
      return {
        ...current,
        models: current.models.map((item) => {
          if (item.name !== event.model) {
            return item
          }
          return {
            ...item,
            available: event.status === 'completed' ? true : item.available,
            download_status: event.status,
            downloaded_bytes: event.downloaded_bytes,
            total_bytes: event.total_bytes,
            progress_percent: event.progress_percent,
            error_message: event.error_message,
            error_code: event.error_code ?? null,
            error_params: event.error_params ?? null,
          }
        }),
      }
    },
  )
}

export function clearDeletedModelInCache(
  queryClient: QueryClient,
  model: TranscriptionModel,
): void {
  queryClient.setQueryData<SystemCapabilities>(
    systemCapabilitiesQueryKey,
    (current) => {
      if (!current) {
        return current
      }
      return {
        ...current,
        models: current.models.map((item) => {
          if (item.name !== model) {
            return item
          }
          return {
            ...item,
            available: false,
            download_status: 'idle',
            downloaded_bytes: 0,
            total_bytes: null,
            progress_percent: 0,
            error_message: null,
            error_code: null,
            error_params: null,
          }
        }),
      }
    },
  )
}

export function useModelDownloadEvents(): void {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (typeof EventSource === 'undefined') {
      return undefined
    }

    let disposed = false
    let eventSource: EventSource | null = null
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null
    let reconnectDelayMs = INITIAL_RECONNECT_DELAY_MS
    let hasConnectedBefore = false

    const handleModelDownload = (event: Event) => {
      if (!(event instanceof MessageEvent) || typeof event.data !== 'string') {
        return
      }

      let parsed: unknown
      try {
        parsed = JSON.parse(event.data)
      } catch {
        return
      }

      if (!isModelDownloadEvent(parsed)) {
        return
      }

      patchModelCapabilityInCache(queryClient, parsed)

      if (parsed.status === 'completed') {
        void queryClient.invalidateQueries({
          queryKey: systemCapabilitiesQueryKey,
        })
      }
    }

    const cleanupConnection = () => {
      if (eventSource !== null) {
        eventSource.removeEventListener('model_download', handleModelDownload)
        eventSource.onopen = null
        eventSource.onerror = null
        eventSource.close()
        eventSource = null
      }
    }

    const connect = () => {
      if (disposed) {
        return
      }

      const source = new EventSource(getModelEventsUrl())
      eventSource = source
      source.addEventListener('model_download', handleModelDownload)

      source.onopen = () => {
        reconnectDelayMs = INITIAL_RECONNECT_DELAY_MS
        if (hasConnectedBefore) {
          void queryClient.invalidateQueries({
            queryKey: systemCapabilitiesQueryKey,
          })
        }
        hasConnectedBefore = true
      }

      source.onerror = () => {
        if (disposed || source.readyState !== EventSource.CLOSED) {
          return
        }
        cleanupConnection()
        const delay = reconnectDelayMs
        reconnectDelayMs = Math.min(
          reconnectDelayMs * 2,
          MAX_RECONNECT_DELAY_MS,
        )
        reconnectTimer = setTimeout(connect, delay)
      }
    }

    connect()

    return () => {
      disposed = true
      if (reconnectTimer !== null) {
        clearTimeout(reconnectTimer)
      }
      cleanupConnection()
    }
  }, [queryClient])
}
