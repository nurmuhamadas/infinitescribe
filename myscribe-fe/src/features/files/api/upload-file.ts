import { httpClient } from '@/lib/http-client'

import type {
  FileLanguage,
  ProjectFile,
  TranscriptionModel,
} from '../types/file'

export interface UploadFilePayload {
  file: File
  language: FileLanguage
  modelName: TranscriptionModel
  folderId: string | null
}

export function uploadFile(
  projectId: string,
  payload: UploadFilePayload,
): Promise<ProjectFile> {
  const formData = new FormData()
  formData.append('file', payload.file)
  formData.append('language', payload.language)
  formData.append('model_name', payload.modelName)
  if (payload.folderId !== null) {
    formData.append('folder_id', payload.folderId)
  }

  return httpClient.post<ProjectFile>(`/projects/${projectId}/files`, formData)
}
