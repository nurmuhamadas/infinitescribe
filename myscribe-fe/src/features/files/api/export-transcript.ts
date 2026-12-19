import { appConfig } from '@/config/env'
import { ApiError } from '@/lib/http-client'

import type { ExportTranscriptPayload } from '../schemas/export-transcript'

export interface ExportTranscriptResult {
  blob: Blob
  filename: string
}

function getFileNameStem(fileName: string): string {
  const trimmed = fileName.trim()
  const dotIndex = trimmed.lastIndexOf('.')
  const stem = dotIndex > 0 ? trimmed.slice(0, dotIndex).trim() : trimmed
  return stem === '' ? 'transcript' : stem
}

function buildFallbackFilename(
  fileName: string,
  formats: readonly string[],
): string {
  const stem = getFileNameStem(fileName)
  if (formats.length === 1 && formats[0] !== undefined) {
    return `${stem}.${formats[0]}`
  }
  return `${stem}-transcript.zip`
}

function parseContentDispositionFilename(header: string | null): string | null {
  if (header === null) {
    return null
  }
  const quotedMatch = /filename="((?:\\.|[^"\\])*)"/i.exec(header)
  if (quotedMatch?.[1] !== undefined) {
    return quotedMatch[1].replace(/\\(["\\])/g, '$1')
  }
  const bareMatch = /filename=([^;]+)/i.exec(header)
  if (bareMatch?.[1] !== undefined) {
    return bareMatch[1].trim()
  }
  return null
}

async function readErrorBody(response: Response): Promise<unknown> {
  const text = await response.text()
  if (text === '') {
    return undefined
  }
  const contentType = response.headers.get('content-type') ?? ''
  if (!contentType.includes('application/json')) {
    return text
  }
  try {
    return JSON.parse(text) as unknown
  } catch {
    return text
  }
}

export async function exportTranscript(
  projectId: string,
  fileId: string,
  payload: ExportTranscriptPayload,
  fallbackFileName: string,
): Promise<ExportTranscriptResult> {
  const normalizedBase = appConfig.apiBaseUrl.replace(/\/+$/, '')
  const url = `${normalizedBase}/projects/${projectId}/files/${fileId}/export`

  const response = await globalThis.fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    const body = await readErrorBody(response)
    throw new ApiError(response, body)
  }

  const blob = await response.blob()
  const filename =
    parseContentDispositionFilename(
      response.headers.get('content-disposition'),
    ) ?? buildFallbackFilename(fallbackFileName, payload.formats)

  return { blob, filename }
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const objectUrl = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = objectUrl
  anchor.download = filename
  anchor.rel = 'noopener'
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(objectUrl)
}
