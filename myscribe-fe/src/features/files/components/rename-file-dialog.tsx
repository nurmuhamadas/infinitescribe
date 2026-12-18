import { useEffect, useRef } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'

import { FormDialog } from '@/components/common/form-dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { extractApiDetail, mapApiMutationError } from '@/utils/api-error'

import { useRenameFile } from '../hooks/use-rename-file'
import {
  renameFileSchema,
  type RenameFileFormPayload,
  type RenameFileFormValues,
} from '../schemas/rename-file'
import type { ProjectFile } from '../types/file'

export interface RenameFileDialogProps {
  projectId: string
  folderId: string | null
  file: ProjectFile | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

const defaultValues: RenameFileFormValues = {
  name: '',
}

const getRenameErrorMessage = (error: unknown): string =>
  mapApiMutationError(
    error,
    (apiError) =>
      extractApiDetail(apiError.body) ??
      'Please check the file name and try again.',
  )

export function RenameFileDialog({
  projectId,
  folderId,
  file,
  open,
  onOpenChange,
}: RenameFileDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<RenameFileFormValues, unknown, RenameFileFormPayload>({
    resolver: zodResolver(renameFileSchema),
    defaultValues,
  })

  const renameMutation = useRenameFile(projectId, folderId)
  const { isPending, isError, error } = renameMutation
  const resetMutation = renameMutation.reset
  const initializedSessionRef = useRef<string | null>(null)

  useEffect(() => {
    if (!open || file === null) {
      initializedSessionRef.current = null
      reset(defaultValues)
      resetMutation()
      return
    }

    if (initializedSessionRef.current === file.id) {
      return
    }
    initializedSessionRef.current = file.id

    reset({ name: file.name })
    resetMutation()
  }, [open, file, reset, resetMutation])

  const onSubmit = (payload: RenameFileFormPayload) => {
    if (file === null) {
      return
    }
    renameMutation.mutate(
      {
        fileId: file.id,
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
      open={open && file !== null}
      onOpenChange={onOpenChange}
      title="Rename File"
      description="Enter a new display name for this file."
      submitLabel="Save changes"
      pendingLabel="Saving…"
      isPending={isPending}
      errorTitle="Could not rename file"
      errorMessage={isError ? getRenameErrorMessage(error) : null}
      onSubmit={(event) => {
        void handleSubmit(onSubmit)(event)
      }}
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="rename-file-name">Name</Label>
        <Input
          id="rename-file-name"
          placeholder="e.g. interview-ep1.mp3"
          autoComplete="off"
          autoFocus
          aria-invalid={errors.name !== undefined}
          aria-describedby={
            errors.name !== undefined ? 'rename-file-name-error' : undefined
          }
          disabled={isPending}
          {...register('name')}
        />
        {errors.name?.message !== undefined ? (
          <p
            id="rename-file-name-error"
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
