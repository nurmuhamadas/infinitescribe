import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { i18n } from '@/lib/i18n'
import { mapApiMutationError, resolveApiErrorMessage } from '@/utils/api-error'

import { useDeleteFile } from '../hooks/use-delete-file'
import type { ProjectFile } from '../types/file'

export interface DeleteFileDialogProps {
  projectId: string
  folderId: string | null
  open: boolean
  onOpenChange: (open: boolean) => void
  file: ProjectFile | null
  onFileDeleted?: (() => Promise<void> | void) | undefined
}

const getDeleteErrorMessage = (error: unknown): string =>
  mapApiMutationError(
    error,
    (apiError) =>
      resolveApiErrorMessage(apiError.body) ??
      i18n.t('files.delete.errorFallback'),
  )

export function DeleteFileDialog({
  projectId,
  folderId,
  open,
  onOpenChange,
  file,
  onFileDeleted,
}: DeleteFileDialogProps) {
  const { t } = useTranslation()
  const { mutate, isPending, isError, error, reset } = useDeleteFile(
    projectId,
    folderId,
    onFileDeleted,
  )

  useEffect(() => {
    if (!open) {
      reset()
    }
  }, [open, reset])

  const handleConfirm = () => {
    if (file === null) {
      return
    }
    mutate(file.id, {
      onSuccess: () => {
        onOpenChange(false)
      },
    })
  }

  const description =
    file === null
      ? ''
      : file.status === 'processing'
        ? t('files.delete.descriptionProcessing', { name: file.name })
        : t('files.delete.description', { name: file.name })

  return (
    <ConfirmDialog
      open={open && file !== null}
      onOpenChange={onOpenChange}
      title={t('files.delete.title')}
      description={description}
      confirmLabel={t('common.delete')}
      pendingLabel={t('files.delete.deleting')}
      variant="destructive"
      isPending={isPending}
      errorTitle={t('files.delete.errorTitle')}
      errorMessage={isError ? getDeleteErrorMessage(error) : null}
      onConfirm={handleConfirm}
    />
  )
}
