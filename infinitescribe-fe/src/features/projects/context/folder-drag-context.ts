import { createContext, use } from 'react'

import type { FileDragData } from '@/features/files'

import type { Folder } from '../types/folder'

export interface FolderDragData {
  type: 'folder'
  folder: Folder
  [key: string]: unknown
}

export type ProjectDragData = FolderDragData | FileDragData

export interface FolderDropData {
  targetParentId: string | null
  targetDepth: number
  [key: string]: unknown
}

export interface FolderDropError {
  kind: 'file' | 'folder'
  error: unknown
}

export interface FolderDragContextValue {
  dropError: FolderDropError | null
  isPendingMove: boolean
  clearDropError: () => void
}

export const FolderDragContext = createContext<FolderDragContextValue | null>(
  null,
)

export function useFolderDrag(): FolderDragContextValue {
  const context = use(FolderDragContext)
  if (context === null) {
    throw new Error('useFolderDrag must be used within a FolderDragProvider')
  }
  return context
}
