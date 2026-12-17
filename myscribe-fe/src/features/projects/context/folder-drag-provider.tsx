import { useCallback, useMemo, useState, type ReactNode } from 'react'

import { DndContext, type CanDropFn, type DragEndEvent } from '@/lib/dnd'

import { useProjectFolderTree } from '../hooks/use-project-folder-tree'
import { useUpdateFolder } from '../hooks/use-update-folder'
import type { Folder } from '../types/folder'
import { getFolderMutationErrorMessage } from '../utils/error-message'
import { createFolderMoveValidator } from '../utils/folder-tree'
import {
  FolderDragContext,
  type FolderDragContextValue,
  type FolderDragData,
  type FolderDropData,
} from './folder-drag-context'

export interface FolderDragProviderProps {
  projectId: string
  onMoved?: ((movedFolder: Folder) => void) | undefined
  children: ReactNode
}

export function FolderDragProvider({
  projectId,
  onMoved,
  children,
}: FolderDragProviderProps) {
  const { nodeById } = useProjectFolderTree(projectId)
  const updateMutation = useUpdateFolder(projectId)
  const [dropError, setDropError] = useState<string | null>(null)

  const clearDropError = useCallback(() => {
    setDropError(null)
  }, [])

  const canDrop = useCallback<CanDropFn<FolderDragData, FolderDropData>>(
    (active, over) => {
      const sourceFolder = active.data.folder
      const sourceNode = nodeById.get(sourceFolder.id)
      const validator = createFolderMoveValidator(sourceFolder, sourceNode)
      return validator(over.data.targetParentId, over.data.targetDepth) === null
    },
    [nodeById],
  )

  const handleDragEnd = useCallback(
    ({ active, over }: DragEndEvent<FolderDragData, FolderDropData>) => {
      if (!over?.isValid) {
        return
      }

      const sourceFolder = active.data.folder
      setDropError(null)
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
    [onMoved, updateMutation],
  )

  const value = useMemo<FolderDragContextValue>(
    () => ({
      dropError,
      isPendingMove: updateMutation.isPending,
      clearDropError,
    }),
    [dropError, updateMutation.isPending, clearDropError],
  )

  return (
    <FolderDragContext value={value}>
      <DndContext<FolderDragData, FolderDropData>
        canDrop={canDrop}
        onDragStart={clearDropError}
        onDragEnd={handleDragEnd}
      >
        {children}
      </DndContext>
    </FolderDragContext>
  )
}
