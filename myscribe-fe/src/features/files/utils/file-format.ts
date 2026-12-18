import { ApiError } from '@/lib/http-client'

import {
  FILE_LANGUAGE_OPTIONS,
  type FileLanguage,
  type FileStatus,
} from '../types/file'

export const SUPPORTED_MEDIA_EXTENSIONS = [
  'mp3',
  'wav',
  'm4a',
  'ogg',
  'flac',
  'aac',
  'webm',
  'mp4',
  'mov',
  'mkv',
] as const

const SUPPORTED_EXTENSION_SET = new Set<string>(SUPPORTED_MEDIA_EXTENSIONS)

export const SUPPORTED_MEDIA_ACCEPT = SUPPORTED_MEDIA_EXTENSIONS.map(
  (ext) => `.${ext}`,
).join(',')

export const MAX_UPLOAD_SIZE_BYTES = 500 * 1024 * 1024 // 500 MB

const UPLOADED_AT_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

export function formatDuration(durationSeconds: number): string {
  const totalSeconds = Math.max(0, Math.round(durationSeconds))
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  const pad = (value: number) => String(value).padStart(2, '0')
  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
  }
  return `${pad(minutes)}:${pad(seconds)}`
}

export function formatUploadedAt(isoTimestamp: string): string {
  const parsed = new Date(isoTimestamp)
  if (Number.isNaN(parsed.getTime())) {
    return isoTimestamp
  }
  return UPLOADED_AT_FORMATTER.format(parsed)
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${String(bytes)} B`
  }
  const kb = bytes / 1024
  if (kb < 1024) {
    return `${kb.toFixed(1)} KB`
  }
  const mb = kb / 1024
  return `${mb.toFixed(1)} MB`
}

export function getLanguageLabel(language: FileLanguage): string {
  return (
    FILE_LANGUAGE_OPTIONS.find((option) => option.value === language)?.label ??
    language
  )
}

const STATUS_LABELS: Record<FileStatus, string> = {
  queued: 'Queued',
  processing: 'Processing',
  completed: 'Completed',
  failed: 'Failed',
}

export function getStatusLabel(status: FileStatus): string {
  return STATUS_LABELS[status]
}

export function validateMediaFile(file: File): string | null {
  const name = file.name.trim()
  const dotIndex = name.lastIndexOf('.')
  const extension = dotIndex > 0 ? name.slice(dotIndex + 1).toLowerCase() : ''

  if (!SUPPORTED_EXTENSION_SET.has(extension)) {
    return `Unsupported file format. Supported formats: ${SUPPORTED_MEDIA_EXTENSIONS.join(', ')}.`
  }

  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    return 'File is too large. Maximum upload size is 500 MB.'
  }

  return null
}

function extractApiDetail(body: unknown): string | null {
  if (
    typeof body === 'object' &&
    body !== null &&
    'detail' in body &&
    typeof body.detail === 'string' &&
    body.detail.trim().length > 0
  ) {
    return body.detail
  }
  return null
}

export function getUploadErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    const detail = extractApiDetail(error.body)
    if (detail !== null) {
      return detail
    }
    if (error.status >= 400 && error.status < 500) {
      return 'Could not upload this file. Check the file and try again.'
    }
    return 'Something went wrong on our end. Try again in a moment.'
  }
  return 'Unable to reach the server. Check your connection and try again.'
}
