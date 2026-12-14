export interface Project {
  id: string
  name: string
  description: string | null
  folder_count: number
  item_count: number
  created_at: string
  updated_at: string
}

export interface ProjectListResponse {
  items: Project[]
  next_cursor: string | null
  prev_cursor: string | null
}
