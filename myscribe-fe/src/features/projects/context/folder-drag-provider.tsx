import { useCallback, useMemo, useState, type ReactNode } from 'react'

import { useMoveFile, type ProjectFile } from '@/features/files'
import { DndContext, type CanDropFn, type DragEndEvent } from '@/lib/dnd'
import { extractApiDetail, mapApiMutationError } from '@/utils/api-error'

import { useProjectFolderTree } from '../hooks/use-project-folder-tree'
import { useUpdateFolder } from '../hooks/use-update-folder'
import type { Folder } from '../types/folder'
import { getFolderMutationErrorMessage } from '../utils/error-message'
import { createFolderMoveValidator } from '../utils/folder-tree'
import {
  FolderDragContext,
  type FolderDragContextValue,
  type FolderDropData,
  type ProjectDragData,
} from './folder-drag-context'

export interface FolderDragProviderProps {
  projectId: string
  onMoved?: ((movedFolder: Folder) => void) | undefined
  onFileMoved?: ((movedFile: ProjectFile) => void) | undefined
  children: ReactNode
}

export function FolderDragProvider({
  projectId,
  onMoved,
  onFileMoved,
  children,
}: FolderDragProviderProps) {
  const { nodeById } = useProjectFolderTree(projectId)
  const updateMutation = useUpdateFolder(projectId)
  const moveFileMutation = useMoveFile(projectId)
  const [dropError, setDropError] = useState<string | null>(null)

  const clearDropError = useCallback(() => {
    setDropError(null)
  }, [])

  const canDrop = useCallback<CanDropFn<ProjectDragData, FolderDropData>>(
    (active, over) => {
      if (active.data.type === 'file') {
        return active.data.file.folder_id !== over.data.targetParentId
      }

      const sourceFolder = active.data.folder
      const sourceNode = nodeById.get(sourceFolder.id)
      const validator = createFolderMoveValidator(sourceFolder, sourceNode)
      return validator(over.data.targetParentId, over.data.targetDepth) === null
    },
    [nodeById],
  )

  const handleDragEnd = useCallback(
    ({ active, over }: DragEndEvent<ProjectDragData, FolderDropData>) => {
      if (!over?.isValid) {
        return
      }

      setDropError(null)

      if (active.data.type === 'file') {
        moveFileMutation.mutate(
          {
            fileId: active.data.file.id,
            folderId: over.data.targetParentId,
          },
          {
            onSuccess: (movedFile) => {
              onFileMoved?.(movedFile)
            },
            onError: (error) => {
              setDropError(
                mapApiMutationError(
                  error,
                  (apiError) =>
                    extractApiDetail(apiError.body) ??
                    'Could not move this file. Please try again.',
                ),
              )
            },
          },
        )
        return
      }

      const sourceFolder = active.data.folder
      updateMutation.mutate(
        {
          folderId: sourceFolder.id,
          parentId: over.data.targetParentId,
        },
        {
          onSuccess: (movedFolder) => {
            onMoved?.(movedFolder)
          },
          onError: (error) => {
            setDropError(
              getFolderMutationErrorMessage(
                error,
                'Could not move this folder. Please try again.',
              ),
            )
          },
        },
      )
    },
    [moveFileMutation, onFileMoved, onMoved, updateMutation],
  )

  const isPendingMove = updateMutation.isPending || moveFileMutation.isPending

  const value = useMemo<FolderDragContextValue>(
    () => ({
      dropError,
      isPendingMove,
      clearDropError,
    }),
    [dropError, isPendingMove, clearDropError],
  )

  return (
    <FolderDragContext value={value}>
      <DndContext<ProjectDragData, FolderDropData>
        canDrop={canDrop}
        onDragStart={clearDropError}
        onDragEnd={handleDragEnd}
      >
        {children}
      </DndContext>
    </FolderDragContext>
  )
}
