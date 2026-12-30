import type { ReactNode, SubmitEventHandler } from 'react'
import { useTranslation } from 'react-i18next'

import { InlineAlert } from '@/components/common/inline-alert'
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
  cancelLabel,
  isPending = false,
  submitDisabled = false,
  errorTitle,
  errorMessage,
  onSubmit,
  children,
}: FormDialogProps) {
  const { t } = useTranslation()
  const resolvedCancelLabel = cancelLabel ?? t('common.cancel')
  const resolvedErrorTitle = errorTitle ?? t('common.actionFailed')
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

        <form
          className="flex min-w-0 flex-col gap-4"
          noValidate
          onSubmit={onSubmit}
        >
          {errorMessage !== undefined && errorMessage !== null ? (
            <InlineAlert
              variant="destructive"
              title={resolvedErrorTitle}
              description={errorMessage}
            />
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
              {resolvedCancelLabel}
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
