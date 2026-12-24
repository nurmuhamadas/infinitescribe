import { appConfig } from '@/config/env'
import type { ModelDownloadEvent, TranscriptionModel } from '@/features/files'
import { httpClient } from '@/lib/http-client'

export function startModelDownload(
  model: TranscriptionModel,
): Promise<ModelDownloadEvent> {
  return httpClient.post<ModelDownloadEvent>(
    `/system/models/${encodeURIComponent(model)}/download`,
  )
}

export function cancelModelDownload(): Promise<ModelDownloadEvent> {
  return httpClient.post<ModelDownloadEvent>('/system/models/download/cancel')
}

export function deleteModel(model: TranscriptionModel): Promise<void> {
  return httpClient.delete(`/system/models/${encodeURIComponent(model)}`)
}

export function getModelEventsUrl(): string {
  const baseUrl = appConfig.apiBaseUrl.replace(/\/+$/, '')
  return `${baseUrl}/system/models/events`
}
