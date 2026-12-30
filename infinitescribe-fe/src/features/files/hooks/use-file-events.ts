import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'

import { getFileEventsUrl } from '../api/file-events'
import type { FileStatusEvent } from '../types/file'
import {
  fileDetailQueryKey,
  fileDetailQueryKeyPrefix,
  patchFileDetailInCache,
} from './use-file-detail'
import {
  patchProjectFileInCache,
  projectFilesQueryKeyPrefix,
} from './use-files'

const VALID_FILE_STATUSES = new Set([
  'queued',
  'processing',
  'completed',
  'failed',
])
const INITIAL_RECONNECT_DELAY_MS = 1_000
const MAX_RECONNECT_DELAY_MS = 10_000

function isFileStatusEvent(value: unknown): value is FileStatusEvent {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  const candidate = value as Record<string, unknown>
  const status = candidate['status']
  const errorMessage = candidate['error_message']
  const errorCode = candidate['error_code']
  const errorParams = candidate['error_params']
  return (
    typeof candidate['file_id'] === 'string' &&
    typeof candidate['project_id'] === 'string' &&
    typeof status === 'string' &&
    VALID_FILE_STATUSES.has(status) &&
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

export function useFileEvents(projectId: string): void {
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

    const handleFileStatus = (event: Event) => {
      if (!(event instanceof MessageEvent) || typeof event.data !== 'string') {
        return
      }

      let parsed: unknown
      try {
        parsed = JSON.parse(event.data)
      } catch {
        return
      }

      if (!isFileStatusEvent(parsed)) {
        return
      }

      patchProjectFileInCache(
        queryClient,
        projectId,
        parsed.file_id,
        (file) => ({
          ...file,
          status: parsed.status,
          progress_percent: parsed.progress_percent,
          error_message: parsed.error_message ?? null,
          error_code: parsed.error_code ?? null,
          error_params: parsed.error_params ?? null,
        }),
      )

      if (parsed.status === 'completed') {
        void queryClient.invalidateQueries({
          queryKey: fileDetailQueryKey(projectId, parsed.file_id),
        })
      } else {
        patchFileDetailInCache(
          queryClient,
          projectId,
          parsed.file_id,
          (detail) => ({
            ...detail,
            status: parsed.status,
            progress_percent: parsed.progress_percent,
            error_message: parsed.error_message ?? null,
            error_code: parsed.error_code ?? null,
            error_params: parsed.error_params ?? null,
          }),
        )
      }
    }

    const cleanupConnection = () => {
      if (eventSource !== null) {
        eventSource.removeEventListener('file_status', handleFileStatus)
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

      const source = new EventSource(getFileEventsUrl(projectId))
      eventSource = source
      source.addEventListener('file_status', handleFileStatus)

      source.onopen = () => {
        reconnectDelayMs = INITIAL_RECONNECT_DELAY_MS
        if (hasConnectedBefore) {
          void queryClient.invalidateQueries({
            queryKey: projectFilesQueryKeyPrefix(projectId),
          })
          void queryClient.invalidateQueries({
            queryKey: fileDetailQueryKeyPrefix(projectId),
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
  }, [projectId, queryClient])
}
