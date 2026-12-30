import {
  ArrowClockwiseIcon,
  ClockCountdownIcon,
  FileTextIcon,
  SpinnerGapIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'

import { AppState } from '@/components/common/app-state'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { getActiveLocale, INTL_LOCALE_MAP } from '@/lib/i18n'

import type { FileDetail } from '../../types/file'
import { clampProgress, resolveFileErrorMessage } from '../../utils/file-format'
import { TranscriptSegmentItem } from './transcript-segment-item'

export interface FileTranscriptPanelProps {
  file: FileDetail
  activeSegmentId: string | null
  isRetrying: boolean
  onRetry: () => void
  onSeekSegment: (startSeconds: number) => void
}

export function FileTranscriptPanel({
  file,
  activeSegmentId,
  isRetrying,
  onRetry,
  onSeekSegment,
}: FileTranscriptPanelProps) {
  const { t } = useTranslation()

  if (file.status === 'queued') {
    return (
      <AppState
        icon={<ClockCountdownIcon className="size-5" />}
        title={t('files.transcript.queuedTitle')}
        description={t('files.transcript.queuedDescription')}
        className="rounded-xl border border-border bg-card py-14"
      />
    )
  }

  if (file.status === 'processing') {
    const progress = clampProgress(file.progress_percent)
    return (
      <section
        aria-label={t('files.transcript.processingAriaLabel')}
        className="flex flex-col items-center justify-center rounded-xl border border-border bg-card px-6 py-14 text-center"
      >
        <div className="mb-3 flex size-10 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-primary">
          <SpinnerGapIcon className="size-5 animate-spin" aria-hidden="true" />
        </div>
        <h2 className="font-heading text-base font-semibold text-foreground">
          {t('files.transcript.processingTitle')}
        </h2>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          {t('files.transcript.processingDescription')}
        </p>
        <div className="mt-5 flex w-full max-w-xs flex-col gap-2">
          <div className="flex items-center justify-between text-xs font-medium text-primary tabular-nums">
            <span>{t('files.transcript.progressLabel')}</span>
            <span>{progress}%</span>
          </div>
          <Progress
            value={progress}
            aria-label={t('files.progressAriaLabel', { name: file.name })}
          />
        </div>
      </section>
    )
  }

  if (file.status === 'failed') {
    const errorMessage = resolveFileErrorMessage(file)
    return (
      <AppState
        role="alert"
        icon={<WarningCircleIcon className="size-5 text-destructive" />}
        title={t('files.transcript.failedTitle')}
        description={errorMessage ?? t('files.transcript.failedFallback')}
        primaryAction={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRetry}
            disabled={isRetrying}
          >
            <ArrowClockwiseIcon data-icon="inline-start" aria-hidden="true" />
            {isRetrying ? t('common.retrying') : t('common.retry')}
          </Button>
        }
        className="border-destructive/25 bg-destructive/4"
      />
    )
  }

  if (file.segments.length === 0) {
    return (
      <AppState
        icon={<FileTextIcon className="size-5" />}
        title={t('files.transcript.emptyTitle')}
        description={t('files.transcript.emptyDescription')}
        className="rounded-xl border border-border bg-card py-14"
      />
    )
  }

  return (
    <section
      aria-label={t('files.transcript.heading')}
      className="flex flex-col gap-3"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading text-base font-semibold tracking-tight text-foreground">
          {t('files.transcript.heading')}
        </h2>
        <span className="text-xs text-muted-foreground tabular-nums">
          {t('files.transcript.segmentCount', {
            count: file.segments.length,
            formattedCount: new Intl.NumberFormat(
              INTL_LOCALE_MAP[getActiveLocale()],
            ).format(file.segments.length),
          })}
        </span>
      </div>

      <ol className="flex flex-col gap-2">
        {file.segments.map((segment) => (
          <TranscriptSegmentItem
            key={segment.id}
            projectId={file.project_id}
            fileId={file.id}
            segment={segment}
            isActive={segment.id === activeSegmentId}
            onSeek={onSeekSegment}
          />
        ))}
      </ol>
    </section>
  )
}
