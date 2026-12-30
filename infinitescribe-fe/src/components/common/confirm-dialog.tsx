import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { InlineAlert } from '@/components/common/inline-alert'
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
import type { Button } from '@/components/ui/button'

export interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  description: ReactNode
  confirmLabel: string
  pendingLabel?: string
  cancelLabel?: string
  variant?: React.ComponentProps<typeof Button>['variant']
  isPending?: boolean
  errorTitle?: string
  errorMessage?: string | null
  onConfirm: () => void
}

/** Controlled confirmation dialog with pending close-blocking and inline error display. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  pendingLabel,
  cancelLabel,
  variant = 'default',
  isPending = false,
  errorTitle,
  errorMessage,
  onConfirm,
}: ConfirmDialogProps) {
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
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>

        {errorMessage !== undefined && errorMessage !== null ? (
          <InlineAlert
            variant="destructive"
            title={resolvedErrorTitle}
            description={errorMessage}
          />
        ) : null}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>
            {resolvedCancelLabel}
          </AlertDialogCancel>
          <AlertDialogAction
            variant={variant}
            disabled={isPending}
            onClick={onConfirm}
          >
            {isPending ? (pendingLabel ?? confirmLabel) : confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
