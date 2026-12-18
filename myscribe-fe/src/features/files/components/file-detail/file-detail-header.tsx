import {
  ArrowClockwiseIcon,
  CalendarBlankIcon,
  ClockIcon,
  CpuIcon,
  DownloadSimpleIcon,
  PencilSimpleIcon,
  TrashIcon,
  TranslateIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react'

import {
  ActionsMenu,
  type ActionMenuItem,
} from '@/components/common/actions-menu'
import { Badge } from '@/components/ui/badge'

import type { FileDetail, FileStatus } from '../../types/file'
import {
  formatDuration,
  formatUploadedAt,
  getLanguageLabel,
  getStatusLabel,
} from '../../utils/file-format'

const STATUS_BADGE_CLASSES: Record<FileStatus, string> = {
  queued: 'border-border bg-muted/70 text-muted-foreground',
  processing: 'border-primary/25 bg-primary/10 text-primary',
  completed:
    'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  failed: 'border-destructive/25 bg-destructive/10 text-destructive',
}

export interface FileDetailHeaderProps {
  file: FileDetail
  isRetrying: boolean
  onRetry: () => void
  onDownload: () => void
  onRename: () => void
  onDelete: () => void
}

export function FileDetailHeader({
  file,
  isRetrying,
  onRetry,
  onDownload,
  onRename,
  onDelete,
}: FileDetailHeaderProps) {
  const menuItems: ActionMenuItem[] = [
    ...(file.status === 'failed'
      ? [
          {
            label: 'Retry',
            icon: <ArrowClockwiseIcon aria-hidden="true" />,
            disabled: isRetrying,
            onSelect: onRetry,
          } satisfies ActionMenuItem,
        ]
      : []),
    {
      label: 'Download File',
      icon: <DownloadSimpleIcon aria-hidden="true" />,
      onSelect: onDownload,
    },
    {
      label: 'Rename File',
      icon: <PencilSimpleIcon aria-hidden="true" />,
      onSelect: onRename,
    },
    {
      label: 'Delete File',
      icon: <TrashIcon aria-hidden="true" />,
      variant: 'destructive',
      onSelect: onDelete,
    },
  ]

  return (
    <header className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <h1 className="font-heading text-2xl font-semibold tracking-tight break-words text-foreground sm:text-3xl">
            {file.name}
          </h1>
          <dl className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
            <div className="inline-flex items-center gap-1.5">
              <dt className="sr-only">Status</dt>
              <dd>
                <Badge
                  variant="outline"
                  className={STATUS_BADGE_CLASSES[file.status]}
                >
                  {file.status === 'failed' ? (
                    <WarningCircleIcon aria-hidden="true" />
                  ) : null}
                  {getStatusLabel(file.status)}
                </Badge>
              </dd>
            </div>

            <div className="inline-flex items-center gap-1.5">
              <CalendarBlankIcon className="size-3.5" aria-hidden="true" />
              <dt className="sr-only">Uploaded at</dt>
              <dd className="tabular-nums">
                {formatUploadedAt(file.created_at)}
              </dd>
            </div>

            <div className="inline-flex items-center gap-1.5">
              <ClockIcon className="size-3.5" aria-hidden="true" />
              <dt className="sr-only">Duration</dt>
              <dd className="font-mono tabular-nums">
                {formatDuration(file.duration_seconds)}
              </dd>
            </div>

            <div className="inline-flex items-center gap-1.5">
              <TranslateIcon className="size-3.5" aria-hidden="true" />
              <dt className="sr-only">Language</dt>
              <dd>{getLanguageLabel(file.language)}</dd>
            </div>

            <div className="inline-flex items-center gap-1.5">
              <CpuIcon className="size-3.5" aria-hidden="true" />
              <dt className="sr-only">Model</dt>
              <dd>
                <span className="inline-flex items-center rounded-md border border-border/80 bg-muted/40 px-1.5 py-0.5 font-mono text-foreground">
                  {file.model_name}
                </span>
              </dd>
            </div>
          </dl>
        </div>

        <ActionsMenu
          ariaLabel={`Actions for ${file.name}`}
          triggerVariant="outline"
          items={menuItems}
        />
      </div>
    </header>
  )
}
