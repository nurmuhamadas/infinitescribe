import {
  ArrowClockwiseIcon,
  ClockCountdownIcon,
  FileTextIcon,
  SpinnerGapIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react'

import { AppState } from '@/components/common/app-state'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'

import type { FileDetail } from '../../types/file'
import { formatTimestamp } from '../../utils/file-format'

const clampProgress = (percent: number): number => {
  if (!Number.isFinite(percent)) {
    return 0
  }
  return Math.max(0, Math.min(100, Math.round(percent)))
}

export interface FileTranscriptPanelProps {
  file: FileDetail
  activeSegmentId: string | null
  isRetrying: boolean
  onRetry: () => void
}

export function FileTranscriptPanel({
  file,
  activeSegmentId,
  isRetrying,
  onRetry,
}: FileTranscriptPanelProps) {
  if (file.status === 'queued') {
    return (
      <AppState
        icon={<ClockCountdownIcon className="size-5" />}
        title="Queued for transcription"
        description="This file is waiting in the local transcription queue. Progress will appear here automatically once processing begins."
        className="rounded-xl border border-border bg-card py-14"
      />
    )
  }

  if (file.status === 'processing') {
    const progress = clampProgress(file.progress_percent)
    return (
      <section
        aria-label="Transcription progress"
        className="flex flex-col items-center justify-center rounded-xl border border-border bg-card px-6 py-14 text-center"
      >
        <div className="mb-3 flex size-10 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-primary">
          <SpinnerGapIcon className="size-5 animate-spin" aria-hidden="true" />
        </div>
        <h2 className="font-heading text-base font-semibold text-foreground">
          Transcribing audio…
        </h2>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          Segments will appear here automatically as soon as transcription
          completes.
        </p>
        <div className="mt-5 flex w-full max-w-xs flex-col gap-2">
          <div className="flex items-center justify-between text-xs font-medium text-primary tabular-nums">
            <span>Progress</span>
            <span>{progress}%</span>
          </div>
          <Progress
            value={progress}
            aria-label={`Transcription progress for ${file.name}`}
          />
        </div>
      </section>
    )
  }

  if (file.status === 'failed') {
    return (
      <AppState
        role="alert"
        icon={<WarningCircleIcon className="size-5 text-destructive" />}
        title="Transcription failed"
        description={
          file.error_message ??
          'Something went wrong while transcribing this file. You can retry the transcription.'
        }
        primaryAction={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRetry}
            disabled={isRetrying}
          >
            <ArrowClockwiseIcon data-icon="inline-start" aria-hidden="true" />
            {isRetrying ? 'Retrying…' : 'Retry'}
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
        title="No transcript segments"
        description="Transcription completed, but no speech segments were detected in this recording."
        className="rounded-xl border border-border bg-card py-14"
      />
    )
  }

  return (
    <section aria-label="Transcript" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading text-base font-semibold tracking-tight text-foreground">
          Transcript
        </h2>
        <span className="text-xs text-muted-foreground tabular-nums">
          {file.segments.length}{' '}
          {file.segments.length === 1 ? 'segment' : 'segments'}
        </span>
      </div>

      <ol className="flex flex-col gap-2">
        {file.segments.map((segment) => {
          const isActive = segment.id === activeSegmentId
          return (
            <li
              key={segment.id}
              data-segment-id={segment.id}
              data-active={isActive ? 'true' : 'false'}
              aria-current={isActive ? 'true' : undefined}
              className={cn(
                'flex flex-col gap-1.5 rounded-xl border px-4 py-3 transition-colors sm:flex-row sm:items-baseline sm:gap-4',
                isActive
                  ? 'border-primary/40 bg-primary/6 ring-1 ring-primary/20'
                  : 'border-border bg-card',
              )}
            >
              <span
                className={cn(
                  'shrink-0 font-mono text-xs tabular-nums',
                  isActive
                    ? 'font-medium text-primary'
                    : 'text-muted-foreground',
                )}
              >
                {formatTimestamp(segment.start_seconds)} –{' '}
                {formatTimestamp(segment.end_seconds)}
              </span>
              <div className="flex min-w-0 flex-1 items-baseline justify-between gap-2">
                <p className="text-sm leading-relaxed text-foreground">
                  {segment.text}
                </p>
                {segment.is_edited ? (
                  <Badge
                    variant="outline"
                    className="shrink-0 text-[10px] text-muted-foreground"
                  >
                    Edited
                  </Badge>
                ) : null}
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
