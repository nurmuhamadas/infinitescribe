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
import { Textarea } from '@/components/ui/textarea'

import { useCreateProject } from '../hooks/use-create-project'
import { useUpdateProject } from '../hooks/use-update-project'
import {
  createProjectSchema,
  type CreateProjectFormValues,
  type CreateProjectPayload,
} from '../schemas/create-project'
import type { Project } from '../types/project'
import { getProjectMutationErrorMessage } from '../utils/error-message'

export interface CreateProjectDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  project?: Project | null
}

const defaultValues: CreateProjectFormValues = {
  name: '',
  description: '',
}

export function CreateProjectDialog({
  open,
  onOpenChange,
  project = null,
}: CreateProjectDialogProps) {
  const isEdit = project !== null
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateProjectFormValues, unknown, CreateProjectPayload>({
    resolver: zodResolver(createProjectSchema),
    defaultValues,
  })

  const createMutation = useCreateProject()
  const updateMutation = useUpdateProject()

  const activeMutation = isEdit ? updateMutation : createMutation
  const { isPending, isError, error } = activeMutation
  const resetCreateMutation = createMutation.reset
  const resetUpdateMutation = updateMutation.reset
  const initializedSessionRef = useRef<string | null>(null)

  useEffect(() => {
    if (!open) {
      initializedSessionRef.current = null
      reset(defaultValues)
      resetCreateMutation()
      resetUpdateMutation()
      return
    }

    const sessionKey = project?.id ?? '__create__'
    if (initializedSessionRef.current === sessionKey) {
      return
    }
    initializedSessionRef.current = sessionKey

    reset(
      project !== null
        ? { name: project.name, description: project.description ?? '' }
        : defaultValues,
    )
    resetCreateMutation()
    resetUpdateMutation()
  }, [open, project, reset, resetCreateMutation, resetUpdateMutation])

  const handleOpenChange = (nextOpen: boolean) => {
    if (isPending && !nextOpen) {
      return
    }
    onOpenChange(nextOpen)
  }

  const onSubmit = (payload: CreateProjectPayload) => {
    const options = {
      onSuccess: () => {
        onOpenChange(false)
      },
    }
    if (project !== null) {
      updateMutation.mutate({ projectId: project.id, payload }, options)
      return
    }
    createMutation.mutate(payload, options)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent showCloseButton={!isPending}>
        <DialogHeader>
          <DialogTitle>
            {isEdit ? 'Edit project' : 'Create project'}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'Update your project’s name and description.'
              : 'Give your project a name and an optional description.'}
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
              <AlertTitle>
                {isEdit
                  ? 'Could not update project'
                  : 'Could not create project'}
              </AlertTitle>
              <AlertDescription>
                {getProjectMutationErrorMessage(
                  error,
                  'Please check your project details and try again.',
                )}
              </AlertDescription>
            </Alert>
          ) : null}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="project-name">Name</Label>
            <Input
              id="project-name"
              placeholder="e.g. Customer interviews"
              autoComplete="off"
              aria-invalid={errors.name !== undefined}
              aria-describedby={
                errors.name !== undefined ? 'project-name-error' : undefined
              }
              disabled={isPending}
              {...register('name')}
            />
            {errors.name?.message !== undefined ? (
              <p
                id="project-name-error"
                role="alert"
                className="text-xs text-destructive"
              >
                {errors.name.message}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="project-description">
              Description{' '}
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
            </Label>
            <Textarea
              id="project-description"
              placeholder="What recordings or transcripts belong here?"
              aria-invalid={errors.description !== undefined}
              aria-describedby={
                errors.description !== undefined
                  ? 'project-description-error'
                  : undefined
              }
              disabled={isPending}
              {...register('description')}
            />
            {errors.description?.message !== undefined ? (
              <p
                id="project-description-error"
                role="alert"
                className="text-xs text-destructive"
              >
                {errors.description.message}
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
              {isEdit
                ? isPending
                  ? 'Saving…'
                  : 'Save changes'
                : isPending
                  ? 'Creating…'
                  : 'Create project'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
