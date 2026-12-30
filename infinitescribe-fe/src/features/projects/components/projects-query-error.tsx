import { WarningCircleIcon } from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'

import { AppState } from '@/components/common/app-state'
import { Button } from '@/components/ui/button'
import { ApiError } from '@/lib/http-client'
import { resolveApiErrorMessage } from '@/utils/api-error'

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
  const { t } = useTranslation()
  const resolved =
    error instanceof ApiError ? resolveApiErrorMessage(error.body) : null
  const reason =
    error instanceof ApiError
      ? t('errors.httpStatus', { status: String(error.status) })
      : t('errors.unreachable')
  const description = resolved ?? `${reason} ${t('errors.tryAgainLater')}`

  return (
    <AppState
      role="alert"
      className="border-solid border-destructive/30 bg-destructive/5"
      icon={<WarningCircleIcon className="text-destructive" />}
      title={title}
      description={description}
      primaryAction={
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          disabled={isRetrying}
        >
          {isRetrying ? t('common.retrying') : t('common.retry')}
        </Button>
      }
    />
  )
}
