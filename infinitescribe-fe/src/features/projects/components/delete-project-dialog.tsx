import { useEffect } from 'react'

import { ConfirmDialog } from '@/components/common/confirm-dialog'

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
    <ConfirmDialog
      open={open && project !== null}
      onOpenChange={onOpenChange}
      title="Delete project"
      description={
        project !== null
          ? `Are you sure you want to delete “${project.name}”? All folders and files inside it will also be permanently deleted. This action cannot be undone.`
          : ''
      }
      confirmLabel="Delete"
      pendingLabel="Deleting…"
      variant="destructive"
      isPending={isPending}
      errorTitle="Could not delete project"
      errorMessage={
        isError
          ? getProjectMutationErrorMessage(
              error,
              'This project could not be deleted. It may have already been removed.',
            )
          : null
      }
      onConfirm={handleConfirm}
    />
  )
}
