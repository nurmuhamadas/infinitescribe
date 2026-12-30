import {
  getActiveLocale,
  i18n,
  INTL_LOCALE_MAP,
  type AppLocale,
} from '@/lib/i18n'
import { resolveApiErrorMessage } from '@/utils/api-error'

import type { FileStatus, ProjectFile } from '../types/file'
import {
  FILE_LANGUAGE_BY_CODE,
  getLocalizedLanguageName,
  type FileLanguage,
} from '../types/languages'

const STATUS_KEYS: Record<
  FileStatus,
  | 'files.status.queued'
  | 'files.status.processing'
  | 'files.status.completed'
  | 'files.status.failed'
> = {
  queued: 'files.status.queued',
  processing: 'files.status.processing',
  completed: 'files.status.completed',
  failed: 'files.status.failed',
}

function getUploadedAtFormatter(locale: AppLocale): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat(INTL_LOCALE_MAP[locale], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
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

export function formatUploadedAt(
  isoTimestamp: string,
  locale: AppLocale = getActiveLocale(),
): string {
  const parsed = new Date(isoTimestamp)
  if (Number.isNaN(parsed.getTime())) {
    return isoTimestamp
  }
  return getUploadedAtFormatter(locale).format(parsed)
}

export function formatFileSize(
  bytes: number,
  locale: AppLocale = getActiveLocale(),
): string {
  const intlLocale = INTL_LOCALE_MAP[locale]
  if (bytes < 1024) {
    return `${new Intl.NumberFormat(intlLocale).format(bytes)} B`
  }
  const decimalFormatter = new Intl.NumberFormat(intlLocale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
  const kb = bytes / 1024
  if (kb < 1024) {
    return `${decimalFormatter.format(kb)} KB`
  }
  const mb = kb / 1024
  if (mb < 1024) {
    return `${decimalFormatter.format(mb)} MB`
  }
  const gb = mb / 1024
  return `${decimalFormatter.format(gb)} GB`
}

export function getLanguageLabel(
  language: FileLanguage,
  locale: AppLocale = getActiveLocale(),
): string {
  const entry = FILE_LANGUAGE_BY_CODE.get(language)
  if (entry === undefined) {
    return language
  }
  return getLocalizedLanguageName(entry, locale)
}

export function resolveFileErrorMessage(
  file: Pick<ProjectFile, 'error_message' | 'error_code' | 'error_params'>,
): string | null {
  return resolveApiErrorMessage({
    error_code: file.error_code,
    error_params: file.error_params,
    detail: file.error_message,
  })
}

export function getStatusLabel(
  status: FileStatus,
  locale: AppLocale = getActiveLocale(),
): string {
  return i18n.t(STATUS_KEYS[status], { lng: locale })
}
