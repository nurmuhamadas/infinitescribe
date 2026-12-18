import type { ReactNode } from 'react'
import { WarningCircleIcon } from '@phosphor-icons/react'
import { cn } from 'cn'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'

export type InlineAlertVariant = 'default' | 'destructive' | 'warning'

export interface InlineAlertProps {
  variant?: InlineAlertVariant
  title: ReactNode
  description?: ReactNode
  icon?: ReactNode
  action?: ReactNode
  className?: string
}

/** Inline status/error banner wrapping Alert with optional icon and trailing action. */
export function InlineAlert({
  variant = 'default',
  title,
  description,
  icon,
  action,
  className,
}: InlineAlertProps) {
  const resolvedIcon =
    icon !== undefined ? (
      icon
    ) : variant === 'destructive' || variant === 'warning' ? (
      <WarningCircleIcon aria-hidden="true" />
    ) : null

  const hasDescription = description !== undefined && description !== null
  const hasAction = action !== undefined && action !== null

  return (
    <Alert
      variant={variant === 'destructive' ? 'destructive' : 'default'}
      className={cn(
        variant === 'warning' &&
          'border-amber-500/40 bg-amber-500/10 text-amber-950 dark:text-amber-100 [&>svg]:text-amber-600 dark:[&>svg]:text-amber-400',
        className,
      )}
    >
      {resolvedIcon}
      <AlertTitle>{title}</AlertTitle>
      {hasDescription || hasAction ? (
        <AlertDescription
          className={cn(
            variant === 'warning' && 'text-amber-900/90 dark:text-amber-100/90',
            hasAction && 'flex items-center justify-between gap-3',
          )}
        >
          {hasAction ? (
            <>
              <span>{description}</span>
              {action}
            </>
          ) : (
            description
          )}
        </AlertDescription>
      ) : null}
    </Alert>
  )
}
