import { useMemo, useState, type ReactNode } from 'react'

import type { ProjectFile } from '@/features/files'

import type { FolderDestination } from '../components/create-folder-dialog'
import type { Folder } from '../types/folder'
import {
  FolderActionsContext,
  type FolderActionsContextValue,
} from './folder-actions-context'

export interface FolderActionsProviderProps {
  onBeforeAction?: (() => void) | undefined
  children: ReactNode
}

export function FolderActionsProvider({
  onBeforeAction,
  children,
}: FolderActionsProviderProps) {
  const [isCreateFolderOpen, setIsCreateFolderOpen] = useState(false)
  const [createFolderParent, setCreateFolderParent] =
    useState<FolderDestination | null>(null)
  const [renameFolderTarget, setRenameFolderTarget] = useState<Folder | null>(
    null,
  )
  const [folderToMove, setFolderToMove] = useState<Folder | null>(null)
  const [fileToMove, setFileToMove] = useState<ProjectFile | null>(null)
  const [folderToDelete, setFolderToDelete] = useState<Folder | null>(null)

  const value = useMemo<FolderActionsContextValue>(
    () => ({
      isCreateFolderOpen,
      createFolderParent,
      renameFolderTarget,
      folderToMove,
      fileToMove,
      folderToDelete,
      createFolder: (parent = null) => {
        onBeforeAction?.()
        setCreateFolderParent(
          parent !== null ? { id: parent.id, name: parent.name } : null,
        )
        setIsCreateFolderOpen(true)
      },
      renameFolder: (folder) => {
        onBeforeAction?.()
        setRenameFolderTarget(folder)
      },
      moveFolder: (folder) => {
        onBeforeAction?.()
        setFolderToMove(folder)
      },
      moveFile: (file) => {
        onBeforeAction?.()
        setFileToMove(file)
      },
      deleteFolder: (folder) => {
        onBeforeAction?.()
        setFolderToDelete(folder)
      },
      setCreateFolderOpen: setIsCreateFolderOpen,
      closeRenameFolder: () => {
        setRenameFolderTarget(null)
      },
      closeMoveFolder: () => {
        setFolderToMove(null)
      },
      closeMoveFile: () => {
        setFileToMove(null)
      },
      closeDeleteFolder: () => {
        setFolderToDelete(null)
      },
    }),
    [
      isCreateFolderOpen,
      createFolderParent,
      renameFolderTarget,
      folderToMove,
      fileToMove,
      folderToDelete,
      onBeforeAction,
    ],
  )

  return <FolderActionsContext value={value}>{children}</FolderActionsContext>
}
