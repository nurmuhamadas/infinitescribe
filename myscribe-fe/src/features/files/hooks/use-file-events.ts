import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'

import { getFileEventsUrl } from '../api/file-events'
import type { FileStatusEvent, ProjectFile } from '../types/file'

const VALID_FILE_STATUSES = new Set([
  'queued',
  'processing',
  'completed',
  'failed',
])

function isFileStatusEvent(value: unknown): value is FileStatusEvent {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  const candidate = value as Record<string, unknown>
  const status = candidate['status']
  const errorMessage = candidate['error_message']
  return (
    typeof candidate['file_id'] === 'string' &&
    typeof candidate['project_id'] === 'string' &&
    typeof status === 'string' &&
    VALID_FILE_STATUSES.has(status) &&
    typeof candidate['progress_percent'] === 'number' &&
    (errorMessage === null ||
      errorMessage === undefined ||
      typeof errorMessage === 'string')
  )
}

export function useFileEvents(projectId: string): void {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (typeof EventSource === 'undefined') {
      return undefined
    }

    const eventSource = new EventSource(getFileEventsUrl(projectId))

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

      queryClient.setQueriesData<ProjectFile[]>(
        { queryKey: ['files', projectId] },
        (existing) => {
          if (!existing?.some((file) => file.id === parsed.file_id)) {
            return existing
          }

          return existing.map((file) =>
            file.id === parsed.file_id
              ? {
                  ...file,
                  status: parsed.status,
                  progress_percent: parsed.progress_percent,
                  error_message: parsed.error_message,
                }
              : file,
          )
        },
      )
    }

    eventSource.addEventListener('file_status', handleFileStatus)

    return () => {
      eventSource.removeEventListener('file_status', handleFileStatus)
      eventSource.close()
    }
  }, [projectId, queryClient])
}
