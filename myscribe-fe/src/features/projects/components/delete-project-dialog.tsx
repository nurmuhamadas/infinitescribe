import { useEffect } from 'react'
import { WarningCircleIcon } from '@phosphor-icons/react'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { ApiError } from '@/lib/http-client'

import { useDeleteProject } from '../hooks/use-delete-project'
import type { Project } from '../types/project'

export interface DeleteProjectDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  project: Project | null
  onDeleted?: () => void
}

const getDeleteErrorMessage = (error: unknown): string => {
  if (error instanceof ApiError) {
    if (error.status >= 400 && error.status < 500) {
      return 'This project could not be deleted. It may have already been removed.'
    }
    return 'Something went wrong on our end. Try again in a moment.'
  }
  return 'Unable to reach the server. Check your connection and try again.'
}

export function DeleteProjectDialog({
  open,
  onOpenChange,
  project,
  onDeleted,
}: DeleteProjectDialogProps) {
  const { mutate, isPending, isError, error, reset } = useDeleteProject()

  useEffect(() => {
    if (!open) {
      reset()
    }
  }, [open, reset])

  const handleOpenChange = (nextOpen: boolean) => {
    if (isPending && !nextOpen) {
      return
    }
    onOpenChange(nextOpen)
  }

  const handleConfirm = () => {
    if (project === null) {
      return
    }
    mutate(project.id, {
      onSuccess: () => {
        onOpenChange(false)
        onDeleted?.()
      },
    })
  }

  return (
    <AlertDialog
      open={open && project !== null}
      onOpenChange={handleOpenChange}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete project</AlertDialogTitle>
          <AlertDialogDescription>
            {project !== null
              ? `Are you sure you want to delete “${project.name}”? This action cannot be undone.`
              : ''}
          </AlertDialogDescription>
        </AlertDialogHeader>

        {isError ? (
          <Alert variant="destructive">
            <WarningCircleIcon />
            <AlertTitle>Could not delete project</AlertTitle>
            <AlertDescription>{getDeleteErrorMessage(error)}</AlertDescription>
          </Alert>
        ) : null}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={isPending}
            onClick={handleConfirm}
          >
            {isPending ? 'Deleting…' : 'Delete'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
