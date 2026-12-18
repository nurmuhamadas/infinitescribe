import { createContext, use } from 'react'

import type { ProjectFile } from '@/features/files'

import type { FolderDestination } from '../components/create-folder-dialog'
import type { Folder } from '../types/folder'

export interface FolderActionsContextValue {
  isCreateFolderOpen: boolean
  createFolderParent: FolderDestination | null
  renameFolderTarget: Folder | null
  folderToMove: Folder | null
  fileToMove: ProjectFile | null
  folderToDelete: Folder | null
  createFolder: (parent?: Folder | null) => void
  renameFolder: (folder: Folder) => void
  moveFolder: (folder: Folder) => void
  moveFile: (file: ProjectFile) => void
  deleteFolder: (folder: Folder) => void
  setCreateFolderOpen: (open: boolean) => void
  closeRenameFolder: () => void
  closeMoveFolder: () => void
  closeMoveFile: () => void
  closeDeleteFolder: () => void
}

export const FolderActionsContext =
  createContext<FolderActionsContextValue | null>(null)

export function useFolderActions(): FolderActionsContextValue {
  const context = use(FolderActionsContext)
  if (context === null) {
    throw new Error(
      'useFolderActions must be used within a FolderActionsProvider',
    )
  }
  return context
}
