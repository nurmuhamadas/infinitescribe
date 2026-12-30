import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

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
  const { t } = useTranslation()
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
      title={t('projects.dialogs.deleteTitle')}
      description={
        project !== null
          ? t('projects.dialogs.deleteDescription', { name: project.name })
          : ''
      }
      confirmLabel={t('common.delete')}
      pendingLabel={t('projects.dialogs.deleting')}
      variant="destructive"
      isPending={isPending}
      errorTitle={t('projects.dialogs.deleteErrorTitle')}
      errorMessage={
        isError
          ? getProjectMutationErrorMessage(
              error,
              t('projects.dialogs.deleteErrorFallback'),
            )
          : null
      }
      onConfirm={handleConfirm}
    />
  )
}
