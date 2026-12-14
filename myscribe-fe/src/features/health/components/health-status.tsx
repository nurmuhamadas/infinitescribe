import {
  CheckCircleIcon,
  CircleNotchIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react'

import { ApiError } from '@/lib/http-client'

import { useHealth } from '../hooks/use-health'

const statusClassName =
  'inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm text-card-foreground'

export function HealthStatus() {
  const { data, error, isError, isPending } = useHealth()

  if (isPending) {
    return (
      <p role="status" className={statusClassName}>
        <CircleNotchIcon
          className="size-4 animate-spin text-muted-foreground"
          aria-hidden="true"
        />
        <span className="text-muted-foreground">Checking the backend…</span>
      </p>
    )
  }

  if (isError) {
    return (
      <p role="alert" className={statusClassName}>
        <WarningCircleIcon
          className="size-4 text-destructive"
          aria-hidden="true"
        />
        <span>
          {error instanceof ApiError
            ? `Backend unavailable (HTTP ${String(error.status)})`
            : 'Backend unreachable'}
        </span>
      </p>
    )
  }

  return (
    <p role="status" className={statusClassName}>
      <CheckCircleIcon
        className="size-4 text-primary-foreground"
        aria-hidden="true"
      />
      <span>
        Connected to the backend — health reports{' '}
        <span className="font-medium">{data.status}</span>
      </span>
    </p>
  )
}
