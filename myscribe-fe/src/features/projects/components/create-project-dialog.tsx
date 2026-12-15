import { useEffect } from 'react'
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
import { ApiError } from '@/lib/http-client'

import { useCreateProject } from '../hooks/use-create-project'
import {
  createProjectSchema,
  type CreateProjectFormValues,
  type CreateProjectPayload,
} from '../schemas/create-project'

export interface CreateProjectDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const defaultValues: CreateProjectFormValues = {
  name: '',
  description: '',
}

const getErrorMessage = (error: unknown): string => {
  if (error instanceof ApiError) {
    if (error.status >= 400 && error.status < 500) {
      return 'Please check your project details and try again.'
    }
    return 'Something went wrong on our end. Try again in a moment.'
  }
  return 'Unable to reach the server. Check your connection and try again.'
}

export function CreateProjectDialog({
  open,
  onOpenChange,
}: CreateProjectDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateProjectFormValues, unknown, CreateProjectPayload>({
    resolver: zodResolver(createProjectSchema),
    defaultValues,
  })

  const {
    mutate,
    isPending,
    isError,
    error,
    reset: resetMutation,
  } = useCreateProject()

  useEffect(() => {
    if (!open) {
      reset(defaultValues)
      resetMutation()
    }
  }, [open, reset, resetMutation])

  const handleOpenChange = (nextOpen: boolean) => {
    if (isPending && !nextOpen) {
      return
    }
    onOpenChange(nextOpen)
  }

  const onSubmit = (payload: CreateProjectPayload) => {
    mutate(payload, {
      onSuccess: () => {
        onOpenChange(false)
      },
    })
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent showCloseButton={!isPending}>
        <DialogHeader>
          <DialogTitle>Create project</DialogTitle>
          <DialogDescription>
            Give your project a name and an optional description.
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
              <AlertTitle>Could not create project</AlertTitle>
              <AlertDescription>{getErrorMessage(error)}</AlertDescription>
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
              {isPending ? 'Creating…' : 'Create project'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
