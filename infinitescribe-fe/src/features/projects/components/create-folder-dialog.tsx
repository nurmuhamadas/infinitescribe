import { useEffect, useRef } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { FolderSimpleIcon, StackSimpleIcon } from '@phosphor-icons/react'
import { useForm } from 'react-hook-form'

import { FormDialog } from '@/components/common/form-dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import { useCreateFolder } from '../hooks/use-create-folder'
import {
  createFolderSchema,
  type CreateFolderFormPayload,
  type CreateFolderFormValues,
} from '../schemas/create-folder'
import type { Folder } from '../types/folder'
import { getFolderMutationErrorMessage } from '../utils/error-message'

export interface FolderDestination {
  id: string
  name: string
}

export interface CreateFolderDialogProps {
  projectId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  parentFolder: FolderDestination | null
  onCreated?: ((folder: Folder) => void) | undefined
}

const defaultValues: CreateFolderFormValues = {
  name: '',
}

export function CreateFolderDialog({
  projectId,
  open,
  onOpenChange,
  parentFolder,
  onCreated,
}: CreateFolderDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateFolderFormValues, unknown, CreateFolderFormPayload>({
    resolver: zodResolver(createFolderSchema),
    defaultValues,
  })

  const createMutation = useCreateFolder(projectId)
  const { isPending, isError, error } = createMutation
  const resetMutation = createMutation.reset
  const initializedSessionRef = useRef<string | null>(null)

  useEffect(() => {
    if (!open) {
      initializedSessionRef.current = null
      reset(defaultValues)
      resetMutation()
      return
    }

    const sessionKey = parentFolder?.id ?? '__root__'
    if (initializedSessionRef.current === sessionKey) {
      return
    }
    initializedSessionRef.current = sessionKey

    reset(defaultValues)
    resetMutation()
  }, [open, parentFolder, reset, resetMutation])

  const onSubmit = (payload: CreateFolderFormPayload) => {
    createMutation.mutate(
      {
        name: payload.name,
        parent_id: parentFolder?.id ?? null,
      },
      {
        onSuccess: (created) => {
          onOpenChange(false)
          onCreated?.(created)
        },
      },
    )
  }

  const destinationName = parentFolder?.name ?? 'Project root'

  const destinationBanner = (
    <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
      {parentFolder === null ? (
        <StackSimpleIcon
          className="size-4 shrink-0 text-primary"
          aria-hidden="true"
        />
      ) : (
        <FolderSimpleIcon
          className="size-4 shrink-0 text-primary"
          aria-hidden="true"
        />
      )}
      <span className="shrink-0">Creating in</span>
      <span className="truncate font-medium text-foreground">
        {destinationName}
      </span>
    </div>
  )

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="New folder"
      description="Create a folder to group related recordings and transcripts."
      beforeForm={destinationBanner}
      submitLabel="Create folder"
      pendingLabel="Creating…"
      isPending={isPending}
      errorTitle="Could not create folder"
      errorMessage={
        isError
          ? getFolderMutationErrorMessage(
              error,
              'Please check the folder name and try again.',
            )
          : null
      }
      onSubmit={(event) => {
        void handleSubmit(onSubmit)(event)
      }}
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="folder-name">Name</Label>
        <Input
          id="folder-name"
          placeholder="e.g. Season 1"
          autoComplete="off"
          autoFocus
          aria-invalid={errors.name !== undefined}
          aria-describedby={
            errors.name !== undefined ? 'folder-name-error' : undefined
          }
          disabled={isPending}
          {...register('name')}
        />
        {errors.name?.message !== undefined ? (
          <p
            id="folder-name-error"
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
