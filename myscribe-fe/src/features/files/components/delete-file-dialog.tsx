import { useEffect } from 'react'

import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { extractApiDetail, mapApiMutationError } from '@/utils/api-error'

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
      extractApiDetail(apiError.body) ??
      'This file could not be deleted. It may have already been removed.',
  )

export function DeleteFileDialog({
  projectId,
  folderId,
  open,
  onOpenChange,
  file,
  onFileDeleted,
}: DeleteFileDialogProps) {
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
        ? `Are you sure you want to delete “${file.name}”? Transcription in progress will be cancelled, and the file and any transcript will be permanently deleted. This action cannot be undone.`
        : `Are you sure you want to delete “${file.name}”? The stored media file and any transcript will be permanently deleted. This action cannot be undone.`

  return (
    <ConfirmDialog
      open={open && file !== null}
      onOpenChange={onOpenChange}
      title="Delete File"
      description={description}
      confirmLabel="Delete"
      pendingLabel="Deleting…"
      variant="destructive"
      isPending={isPending}
      errorTitle="Could not delete file"
      errorMessage={isError ? getDeleteErrorMessage(error) : null}
      onConfirm={handleConfirm}
    />
  )
}
