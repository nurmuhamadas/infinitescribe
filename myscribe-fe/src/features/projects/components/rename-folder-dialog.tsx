import { useEffect, useRef } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { WarningCircleIcon } from '@phosphor-icons/react'
import { useForm } from 'react-hook-form'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import { useUpdateFolder } from '../hooks/use-update-folder'
import {
  createFolderSchema,
  type CreateFolderFormPayload,
  type CreateFolderFormValues,
} from '../schemas/create-folder'
import type { Folder } from '../types/folder'
import { getFolderMutationErrorMessage } from '../utils/error-message'

export interface RenameFolderDialogProps {
  projectId: string
  folder: Folder | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

const defaultValues: CreateFolderFormValues = {
  name: '',
}

export function RenameFolderDialog({
  projectId,
  folder,
  open,
  onOpenChange,
}: RenameFolderDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateFolderFormValues, unknown, CreateFolderFormPayload>({
    resolver: zodResolver(createFolderSchema),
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

  const handleOpenChange = (nextOpen: boolean) => {
    if (isPending && !nextOpen) {
      return
    }
    onOpenChange(nextOpen)
  }

  const onSubmit = (payload: CreateFolderFormPayload) => {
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
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent showCloseButton={!isPending}>
        <DialogHeader>
          <DialogTitle>Rename folder</DialogTitle>
          <DialogDescription>
            Enter a new name for this folder.
          </DialogDescription>
        </DialogHeader>

        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={(event) => {
            void handleSubmit(onSubmit)(event)
          }}
        >
          {isError ? (
            <Alert variant="destructive">
              <WarningCircleIcon />
              <AlertTitle>Could not rename folder</AlertTitle>
              <AlertDescription>
                {getFolderMutationErrorMessage(
                  error,
                  'Please check the folder name and try again.',
                )}
              </AlertDescription>
            </Alert>
          ) : null}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="rename-folder-name">Name</Label>
            <Input
              id="rename-folder-name"
              placeholder="e.g. Season 1"
              autoComplete="off"
              autoFocus
              aria-invalid={errors.name !== undefined}
              aria-describedby={
                errors.name !== undefined
                  ? 'rename-folder-name-error'
                  : undefined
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

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => {
                handleOpenChange(false)
              }}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? 'Saving…' : 'Save changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
