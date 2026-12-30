import { CircleNotchIcon, WarningCircleIcon } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { ApiError } from '@/lib/http-client'

import { useHealth } from '../hooks/use-health'

const statusClassName =
  'inline-flex items-center gap-2.5 rounded-lg border border-border bg-card px-3.5 py-2 text-sm text-card-foreground'

interface StatusRowProps {
  role: 'alert' | 'status'
  children: ReactNode
}

function StatusRow({ role, children }: StatusRowProps) {
  return (
    <p role={role} className={statusClassName}>
      {children}
    </p>
  )
}

export function HealthStatus() {
  const { t } = useTranslation()
  const { data, error, isError, isPending } = useHealth()

  if (isPending) {
    return (
      <StatusRow role="status">
        <CircleNotchIcon
          className="size-4 animate-spin text-muted-foreground"
          aria-hidden="true"
        />
        <span className="text-muted-foreground">{t('health.checking')}</span>
      </StatusRow>
    )
  }

  if (isError) {
    return (
      <StatusRow role="alert">
        <WarningCircleIcon
          className="size-4 text-destructive"
          aria-hidden="true"
        />
        <span>
          {error instanceof ApiError
            ? t('health.unavailable', { status: error.status })
            : t('health.unreachable')}
        </span>
      </StatusRow>
    )
  }

  return (
    <StatusRow role="status">
      <span
        className="size-2 shrink-0 rounded-full bg-primary"
        aria-hidden="true"
      />
      <span>
        {t('health.connectedPrefix')}{' '}
        <span className="font-medium">{data.status}</span>
      </span>
    </StatusRow>
  )
}
