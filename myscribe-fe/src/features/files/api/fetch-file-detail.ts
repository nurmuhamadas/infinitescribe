import { appConfig } from '@/config/env'
import { httpClient } from '@/lib/http-client'

import type { FileDetail } from '../types/file'

export function fetchFileDetail(
  projectId: string,
  fileId: string,
): Promise<FileDetail> {
  return httpClient.get<FileDetail>(`/projects/${projectId}/files/${fileId}`)
}

export function getFileAudioUrl(projectId: string, fileId: string): string {
  const normalizedBase = appConfig.apiBaseUrl.replace(/\/+$/, '')
  return `${normalizedBase}/projects/${projectId}/files/${fileId}/audio`
}
