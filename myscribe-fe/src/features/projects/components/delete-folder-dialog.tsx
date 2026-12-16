import { useEffect } from 'react'

import { ConfirmDialog } from '@/components/common/confirm-dialog'

import { useDeleteFolder } from '../hooks/use-delete-folder'
import type { Folder } from '../types/folder'
import { getFolderMutationErrorMessage } from '../utils/error-message'

export interface DeleteFolderDialogProps {
  projectId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  folder: Folder | null
  onDeleted?: (deletedFolder: Folder) => void
}

export function DeleteFolderDialog({
  projectId,
  open,
  onOpenChange,
  folder,
  onDeleted,
}: DeleteFolderDialogProps) {
  const { mutate, isPending, isError, error, reset } =
    useDeleteFolder(projectId)

  useEffect(() => {
    if (!open) {
      reset()
    }
  }, [open, reset])

  const handleConfirm = () => {
    if (folder === null) {
      return
    }
    mutate(folder.id, {
      onSuccess: () => {
        onOpenChange(false)
        onDeleted?.(folder)
      },
    })
  }

  return (
    <ConfirmDialog
      open={open && folder !== null}
      onOpenChange={onOpenChange}
      title="Delete folder"
      description={
        folder !== null
          ? `Are you sure you want to delete “${folder.name}”? All folders and files inside it will also be permanently deleted. This action cannot be undone.`
          : ''
      }
      confirmLabel="Delete"
      pendingLabel="Deleting…"
      variant="destructive"
      isPending={isPending}
      errorTitle="Could not delete folder"
      errorMessage={
        isError
          ? getFolderMutationErrorMessage(
              error,
              'This folder could not be deleted. It may have already been removed.',
            )
          : null
      }
      onConfirm={handleConfirm}
    />
  )
}
