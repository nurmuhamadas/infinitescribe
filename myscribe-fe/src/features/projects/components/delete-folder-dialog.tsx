import { useEffect } from 'react'
import { WarningCircleIcon } from '@phosphor-icons/react'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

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

  const handleOpenChange = (nextOpen: boolean) => {
    if (isPending && !nextOpen) {
      return
    }
    onOpenChange(nextOpen)
  }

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
    <AlertDialog open={open && folder !== null} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete folder</AlertDialogTitle>
          <AlertDialogDescription>
            {folder !== null
              ? `Are you sure you want to delete “${folder.name}”? All folders and files inside it will also be permanently deleted. This action cannot be undone.`
              : ''}
          </AlertDialogDescription>
        </AlertDialogHeader>

        {isError ? (
          <Alert variant="destructive">
            <WarningCircleIcon />
            <AlertTitle>Could not delete folder</AlertTitle>
            <AlertDescription>
              {getFolderMutationErrorMessage(
                error,
                'This folder could not be deleted. It may have already been removed.',
              )}
            </AlertDescription>
          </Alert>
        ) : null}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={isPending}
            onClick={handleConfirm}
          >
            {isPending ? 'Deleting…' : 'Delete'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
