import { appConfig } from '@/config/env'

export function getFileEventsUrl(projectId: string): string {
  const baseUrl = appConfig.apiBaseUrl.replace(/\/+$/, '')
  return `${baseUrl}/projects/${projectId}/files/events`
}
