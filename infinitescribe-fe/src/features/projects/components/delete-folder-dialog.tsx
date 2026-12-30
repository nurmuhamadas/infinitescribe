import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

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
  const { t } = useTranslation()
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
      title={t('folders.dialogs.deleteTitle')}
      description={
        folder !== null
          ? t('folders.dialogs.deleteDescription', { name: folder.name })
          : ''
      }
      confirmLabel={t('common.delete')}
      pendingLabel={t('folders.dialogs.deleting')}
      variant="destructive"
      isPending={isPending}
      errorTitle={t('folders.dialogs.deleteErrorTitle')}
      errorMessage={
        isError
          ? getFolderMutationErrorMessage(
              error,
              t('folders.dialogs.deleteErrorFallback'),
            )
          : null
      }
      onConfirm={handleConfirm}
    />
  )
}
