import { useEffect, useRef } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import { FormDialog } from '@/components/common/form-dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import { useUpdateFolder } from '../hooks/use-update-folder'
import {
  folderNameSchema,
  type FolderNameFormPayload,
  type FolderNameFormValues,
} from '../schemas/create-folder'
import type { Folder } from '../types/folder'
import { getFolderMutationErrorMessage } from '../utils/error-message'

export interface RenameFolderDialogProps {
  projectId: string
  folder: Folder | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

const defaultValues: FolderNameFormValues = {
  name: '',
}

export function RenameFolderDialog({
  projectId,
  folder,
  open,
  onOpenChange,
}: RenameFolderDialogProps) {
  const { t } = useTranslation()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FolderNameFormValues, unknown, FolderNameFormPayload>({
    resolver: zodResolver(folderNameSchema),
    defaultValues,
  })

  const updateMutation = useUpdateFolder(projectId)
  const { isPending, isError, error } = updateMutation
  const resetMutation = updateMutation.reset
  const initializedSessionRef = useRef<string | null>(null)

  useEffect(() => {
    if (!open || folder === null) {
      initializedSessionRef.current = null
      reset(defaultValues)
      resetMutation()
      return
    }

    if (initializedSessionRef.current === folder.id) {
      return
    }
    initializedSessionRef.current = folder.id

    reset({ name: folder.name })
    resetMutation()
  }, [open, folder, reset, resetMutation])

  const onSubmit = (payload: FolderNameFormPayload) => {
    if (folder === null) {
      return
    }
    updateMutation.mutate(
      {
        folderId: folder.id,
        name: payload.name,
      },
      {
        onSuccess: () => {
          onOpenChange(false)
        },
      },
    )
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('folders.dialogs.renameTitle')}
      description={t('folders.dialogs.renameDescription')}
      submitLabel={t('folders.dialogs.renameSubmit')}
      pendingLabel={t('folders.dialogs.saving')}
      isPending={isPending}
      errorTitle={t('folders.dialogs.renameErrorTitle')}
      errorMessage={
        isError
          ? getFolderMutationErrorMessage(
              error,
              t('folders.dialogs.clientErrorFallback'),
            )
          : null
      }
      onSubmit={(event) => {
        void handleSubmit(onSubmit)(event)
      }}
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="rename-folder-name">
          {t('folders.dialogs.nameLabel')}
        </Label>
        <Input
          id="rename-folder-name"
          placeholder={t('folders.dialogs.namePlaceholder')}
          autoComplete="off"
          autoFocus
          aria-invalid={errors.name !== undefined}
          aria-describedby={
            errors.name !== undefined ? 'rename-folder-name-error' : undefined
          }
          disabled={isPending}
          {...register('name')}
        />
        {errors.name?.message !== undefined ? (
          <p
            id="rename-folder-name-error"
            role="alert"
            className="text-xs text-destructive"
          >
            {errors.name.message}
          </p>
        ) : null}
      </div>
    </FormDialog>
  )
}
