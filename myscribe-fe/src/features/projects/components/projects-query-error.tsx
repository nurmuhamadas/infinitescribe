import { WarningCircleIcon } from '@phosphor-icons/react'

import { AppState } from '@/components/common/app-state'
import { Button } from '@/components/ui/button'
import { ApiError } from '@/lib/http-client'

interface ProjectsQueryErrorProps {
  title: string
  error: unknown
  onRetry: () => void
  isRetrying: boolean
}

export function ProjectsQueryError({
  title,
  error,
  onRetry,
  isRetrying,
}: ProjectsQueryErrorProps) {
  const reason =
    error instanceof ApiError
      ? `The server answered with HTTP ${String(error.status)}.`
      : 'The server could not be reached.'

  return (
    <AppState
      role="alert"
      className="border-solid border-destructive/30 bg-destructive/5"
      icon={<WarningCircleIcon className="text-destructive" />}
      title={title}
      description={`${reason} Try again in a moment.`}
      primaryAction={
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          disabled={isRetrying}
        >
          {isRetrying ? 'Retrying…' : 'Retry'}
        </Button>
      }
    />
  )
}
