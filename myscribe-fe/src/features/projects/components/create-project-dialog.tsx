import { useEffect, useRef } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'

import { FormDialog } from '@/components/common/form-dialog'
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
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? 'Edit project' : 'Create project'}
      description={
        isEdit
          ? 'Update your project’s name and description.'
          : 'Give your project a name and an optional description.'
      }
      submitLabel={isEdit ? 'Save changes' : 'Create project'}
      pendingLabel={isEdit ? 'Saving…' : 'Creating…'}
      isPending={isPending}
      errorTitle={
        isEdit ? 'Could not update project' : 'Could not create project'
      }
      errorMessage={
        isError
          ? getProjectMutationErrorMessage(
              error,
              'Please check your project details and try again.',
            )
          : null
      }
      onSubmit={(event) => {
        void handleSubmit(onSubmit)(event)
      }}
    >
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
          <span className="font-normal text-muted-foreground">(optional)</span>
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
    </FormDialog>
  )
}
