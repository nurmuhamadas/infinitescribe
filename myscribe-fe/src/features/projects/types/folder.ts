export const MAX_FOLDER_DEPTH = 3

export interface Folder {
  id: string
  project_id: string
  parent_id: string | null
  name: string
  created_at: string
  updated_at: string
}

export interface FolderTreeNode {
  folder: Folder
  depth: number
  children: FolderTreeNode[]
}
