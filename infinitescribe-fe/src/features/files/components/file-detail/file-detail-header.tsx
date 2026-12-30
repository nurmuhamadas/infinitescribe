import {
  ArrowClockwiseIcon,
  CalendarBlankIcon,
  ClockIcon,
  CpuIcon,
  DownloadSimpleIcon,
  ExportIcon,
  PencilSimpleIcon,
  TrashIcon,
  TranslateIcon,
} from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'

import {
  ActionsMenu,
  type ActionMenuItem,
} from '@/components/common/actions-menu'

import type { FileDetail } from '../../types/file'
import {
  formatDuration,
  formatUploadedAt,
  getLanguageLabel,
} from '../../utils/file-format'
import { FileStatusBadge } from '../file-status-badge'

export interface FileDetailHeaderProps {
  file: FileDetail
  isRetrying: boolean
  onRetry: () => void
  onExport?: (() => void) | undefined
  onDownload: () => void
  onRename: () => void
  onDelete: () => void
}

export function FileDetailHeader({
  file,
  isRetrying,
  onRetry,
  onExport,
  onDownload,
  onRename,
  onDelete,
}: FileDetailHeaderProps) {
  const { t } = useTranslation()
  const menuItems: ActionMenuItem[] = [
    ...(file.status === 'failed'
      ? [
          {
            label: t('common.retry'),
            icon: <ArrowClockwiseIcon aria-hidden="true" />,
            disabled: isRetrying,
            onSelect: onRetry,
          } satisfies ActionMenuItem,
        ]
      : []),
    ...(file.status === 'completed' && onExport !== undefined
      ? [
          {
            label: t('files.actions.exportTranscript'),
            icon: <ExportIcon aria-hidden="true" />,
            onSelect: onExport,
          } satisfies ActionMenuItem,
        ]
      : []),
    {
      label: t('files.actions.download'),
      icon: <DownloadSimpleIcon aria-hidden="true" />,
      onSelect: onDownload,
    },
    {
      label: t('files.actions.rename'),
      icon: <PencilSimpleIcon aria-hidden="true" />,
      onSelect: onRename,
    },
    {
      label: t('files.actions.delete'),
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
              <dt className="sr-only">{t('files.columns.status')}</dt>
              <dd>
                <FileStatusBadge status={file.status} />
              </dd>
            </div>

            <div className="inline-flex items-center gap-1.5">
              <CalendarBlankIcon className="size-3.5" aria-hidden="true" />
              <dt className="sr-only">{t('files.columns.uploadedAt')}</dt>
              <dd className="tabular-nums">
                {formatUploadedAt(file.created_at)}
              </dd>
            </div>

            <div className="inline-flex items-center gap-1.5">
              <ClockIcon className="size-3.5" aria-hidden="true" />
              <dt className="sr-only">{t('files.columns.duration')}</dt>
              <dd className="font-mono tabular-nums">
                {formatDuration(file.duration_seconds)}
              </dd>
            </div>

            <div className="inline-flex items-center gap-1.5">
              <TranslateIcon className="size-3.5" aria-hidden="true" />
              <dt className="sr-only">{t('files.columns.language')}</dt>
              <dd>{getLanguageLabel(file.language)}</dd>
            </div>

            <div className="inline-flex items-center gap-1.5">
              <CpuIcon className="size-3.5" aria-hidden="true" />
              <dt className="sr-only">{t('files.columns.model')}</dt>
              <dd>
                <span className="inline-flex items-center rounded-md border border-border/80 bg-muted/40 px-1.5 py-0.5 font-mono text-foreground">
                  {file.model_name}
                </span>
              </dd>
            </div>
          </dl>
        </div>

        <ActionsMenu
          ariaLabel={t('common.actionsFor', { name: file.name })}
          triggerVariant="outline"
          items={menuItems}
        />
      </div>
    </header>
  )
}
