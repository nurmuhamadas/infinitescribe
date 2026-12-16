import type { ReactNode, SubmitEventHandler } from 'react'
import { WarningCircleIcon } from '@phosphor-icons/react'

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

export interface FormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  description: ReactNode
  beforeForm?: ReactNode
  submitLabel: string
  pendingLabel?: string
  cancelLabel?: string
  isPending?: boolean
  submitDisabled?: boolean
  errorTitle?: string
  errorMessage?: string | null
  onSubmit: SubmitEventHandler<HTMLFormElement>
  children: ReactNode
}

/** Form-library-agnostic dialog shell with pending close-blocking, inline error alert, and footer actions. */
export function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  beforeForm,
  submitLabel,
  pendingLabel,
  cancelLabel = 'Cancel',
  isPending = false,
  submitDisabled = false,
  errorTitle = 'Action failed',
  errorMessage,
  onSubmit,
  children,
}: FormDialogProps) {
  const handleOpenChange = (nextOpen: boolean) => {
    if (isPending && !nextOpen) {
      return
    }
    onOpenChange(nextOpen)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent showCloseButton={!isPending}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        {beforeForm}

        <form className="flex flex-col gap-4" noValidate onSubmit={onSubmit}>
          {errorMessage !== undefined && errorMessage !== null ? (
            <Alert variant="destructive">
              <WarningCircleIcon />
              <AlertTitle>{errorTitle}</AlertTitle>
              <AlertDescription>{errorMessage}</AlertDescription>
            </Alert>
          ) : null}

          {children}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => {
                handleOpenChange(false)
              }}
            >
              {cancelLabel}
            </Button>
            <Button type="submit" disabled={isPending || submitDisabled}>
              {isPending ? (pendingLabel ?? submitLabel) : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
