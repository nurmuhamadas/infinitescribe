import {
  FILE_LANGUAGE_OPTIONS,
  type FileLanguage,
  type FileStatus,
} from '../types/file'

const UPLOADED_AT_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

const STATUS_LABELS: Record<FileStatus, string> = {
  queued: 'Queued',
  processing: 'Processing',
  completed: 'Completed',
  failed: 'Failed',
}

function formatClockSeconds(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  const pad = (value: number) => String(value).padStart(2, '0')
  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
  }
  return `${pad(minutes)}:${pad(seconds)}`
}

export function formatDuration(durationSeconds: number): string {
  if (!Number.isFinite(durationSeconds) || durationSeconds < 0) {
    return '00:00'
  }
  return formatClockSeconds(Math.round(durationSeconds))
}

export function formatTimestamp(secondsValue: number): string {
  if (!Number.isFinite(secondsValue) || secondsValue < 0) {
    return '00:00'
  }
  return formatClockSeconds(Math.floor(secondsValue))
}

export function clampProgress(percent: number): number {
  if (!Number.isFinite(percent)) {
    return 0
  }
  return Math.max(0, Math.min(100, Math.round(percent)))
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

export function getStatusLabel(status: FileStatus): string {
  return STATUS_LABELS[status]
}
