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

import { useDeleteProject } from '../hooks/use-delete-project'
import type { Project } from '../types/project'
import { getProjectMutationErrorMessage } from '../utils/error-message'

export interface DeleteProjectDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  project: Project | null
  onDeleted?: () => void
}

export function DeleteProjectDialog({
  open,
  onOpenChange,
  project,
  onDeleted,
}: DeleteProjectDialogProps) {
  const { mutate, isPending, isError, error, reset } = useDeleteProject()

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
    if (project === null) {
      return
    }
    mutate(project.id, {
      onSuccess: () => {
        onOpenChange(false)
        onDeleted?.()
      },
    })
  }

  return (
    <AlertDialog
      open={open && project !== null}
      onOpenChange={handleOpenChange}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete project</AlertDialogTitle>
          <AlertDialogDescription>
            {project !== null
              ? `Are you sure you want to delete “${project.name}”? All folders and files inside it will also be permanently deleted. This action cannot be undone.`
              : ''}
          </AlertDialogDescription>
        </AlertDialogHeader>

        {isError ? (
          <Alert variant="destructive">
            <WarningCircleIcon />
            <AlertTitle>Could not delete project</AlertTitle>
            <AlertDescription>
              {getProjectMutationErrorMessage(
                error,
                'This project could not be deleted. It may have already been removed.',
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
