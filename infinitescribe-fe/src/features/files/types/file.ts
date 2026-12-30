import type { FileLanguage } from './languages'

export type { FileLanguage } from './languages'

export type FileStatus = 'queued' | 'processing' | 'completed' | 'failed'

export const TRANSCRIPTION_MODELS = [
  'tiny',
  'base',
  'small',
  'medium',
  'large-v3',
  'large-v3-turbo',
] as const

export type TranscriptionModel = (typeof TRANSCRIPTION_MODELS)[number]

export interface ProjectFile {
  id: string
  project_id: string
  folder_id: string | null
  name: string
  original_filename: string
  mime_type: string
  size_bytes: number
  duration_seconds: number
  language: FileLanguage
  model_name: TranscriptionModel
  status: FileStatus
  progress_percent: number
  error_message: string | null
  error_code?: string | null
  error_params?: Record<string, unknown> | null
  created_at: string
  updated_at: string
}

export type ModelDownloadStatus =
  'idle' | 'downloading' | 'completed' | 'cancelled' | 'failed'

export interface ModelDownloadEvent {
  model: TranscriptionModel
  status: ModelDownloadStatus
  downloaded_bytes: number
  total_bytes: number | null
  progress_percent: number
  error_message: string | null
  error_code?: string | null
  error_params?: Record<string, unknown> | null
}

export interface ModelCapability {
  name: TranscriptionModel
  available: boolean
  estimated_size_bytes?: number
  download_status?: ModelDownloadStatus
  downloaded_bytes?: number
  total_bytes?: number | null
  progress_percent?: number
  error_message?: string | null
  error_code?: string | null
  error_params?: Record<string, unknown> | null
}

export type ComputeDevice = 'cuda' | 'cpu'

export interface SystemCapabilities {
  whisper_cache_dir: string
  models: ModelCapability[]
  compute_device: ComputeDevice
  cuda_device_count: number
  compute_warning: string | null
  compute_warning_code?: string | null
  compute_warning_params?: Record<string, unknown> | null
  storage_dir: string
  max_upload_size_bytes: number
}

export interface FileStatusEvent {
  file_id: string
  project_id: string
  folder_id: string | null
  status: FileStatus
  progress_percent: number
  error_message: string | null
  error_code?: string | null
  error_params?: Record<string, unknown> | null
}

export interface TranscriptSegment {
  id: string
  position: number
  start_seconds: number
  end_seconds: number
  text: string
  is_edited: boolean
  created_at: string
  updated_at: string
}

export interface FileDetail extends ProjectFile {
  segments: TranscriptSegment[]
}

export interface FileDragData {
  type: 'file'
  file: ProjectFile
  [key: string]: unknown
}
