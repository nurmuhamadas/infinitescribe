import { appConfig } from '@/config/env'

export function getFileDownloadUrl(projectId: string, fileId: string): string {
  const normalizedBase = appConfig.apiBaseUrl.replace(/\/+$/, '')
  return `${normalizedBase}/projects/${projectId}/files/${fileId}/download`
}

export function downloadFile(
  projectId: string,
  fileId: string,
  fileName: string,
): void {
  const anchor = document.createElement('a')
  anchor.href = getFileDownloadUrl(projectId, fileId)
  anchor.download = fileName
  anchor.rel = 'noopener'
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
}
