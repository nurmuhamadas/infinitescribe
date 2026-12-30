import { WarningCircleIcon } from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'

import { Badge } from '@/components/ui/badge'
import { isSupportedLocale } from '@/lib/i18n'

import type { FileStatus } from '../types/file'
import { getStatusLabel } from '../utils/file-format'

const STATUS_BADGE_CLASSES: Record<FileStatus, string> = {
  queued: 'border-border bg-muted/70 text-muted-foreground',
  processing: 'border-primary/25 bg-primary/10 text-primary',
  completed:
    'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  failed: 'border-destructive/25 bg-destructive/10 text-destructive',
}

export interface FileStatusBadgeProps {
  status: FileStatus
}

export function FileStatusBadge({ status }: FileStatusBadgeProps) {
  const { i18n } = useTranslation()
  const locale = isSupportedLocale(i18n.language) ? i18n.language : undefined

  return (
    <Badge variant="outline" className={STATUS_BADGE_CLASSES[status]}>
      {status === 'failed' ? <WarningCircleIcon aria-hidden="true" /> : null}
      {getStatusLabel(status, locale)}
    </Badge>
  )
}
