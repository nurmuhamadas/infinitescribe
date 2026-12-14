import type { CursorPage } from '@/types/pagination'

export interface Project {
  id: string
  name: string
  description: string | null
  folder_count: number
  item_count: number
  created_at: string
  updated_at: string
}

export type ProjectListResponse = CursorPage<Project>
