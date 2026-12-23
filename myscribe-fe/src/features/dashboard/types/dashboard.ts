import type { FileStatus } from '@/features/files'

export interface DashboardRecentFile {
  id: string
  project_id: string
  project_name: string
  name: string
  duration_seconds: number
  status: FileStatus
  created_at: string
}

export interface DashboardSummary {
  completed_duration_seconds: number
  completed_file_count: number
  project_count: number
  recent_files: DashboardRecentFile[]
}
