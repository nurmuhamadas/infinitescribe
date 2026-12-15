import type { CursorPage } from '@/types/pagination'

export const PROJECT_SORT_OPTIONS = [
  'name_asc',
  'name_desc',
  'created_desc',
  'created_asc',
] as const

export type ProjectSort = (typeof PROJECT_SORT_OPTIONS)[number]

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
