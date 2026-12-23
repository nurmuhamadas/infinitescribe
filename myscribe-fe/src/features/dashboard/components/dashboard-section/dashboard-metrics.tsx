import {
  CheckCircleIcon,
  ClockIcon,
  FolderSimpleIcon,
} from '@phosphor-icons/react'

import { formatTranscribedHours } from '../../utils/format-transcribed-hours'

export interface DashboardMetricsProps {
  completedDurationSeconds: number
  completedFileCount: number
  projectCount: number
}

export function DashboardMetrics({
  completedDurationSeconds,
  completedFileCount,
  projectCount,
}: DashboardMetricsProps) {
  const { hours, breakdown } = formatTranscribedHours(completedDurationSeconds)

  return (
    <div className="grid grid-cols-1 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card sm:grid-cols-3 sm:divide-x sm:divide-y-0">
      <div className="relative flex flex-col justify-between gap-4 p-6 sm:col-span-2 sm:p-7">
        <span
          className="absolute inset-y-6 left-0 w-1 rounded-r-full bg-primary"
          aria-hidden="true"
        />
        <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <ClockIcon className="size-4 text-primary" aria-hidden="true" />
          <span>Total transcribed</span>
        </div>
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
          <span className="font-heading text-4xl font-semibold tracking-tight text-foreground tabular-nums sm:text-5xl">
            {hours}
          </span>
          <span className="font-heading text-lg font-medium text-muted-foreground">
            hrs
          </span>
        </div>
        <p className="text-sm text-muted-foreground">
          {breakdown !== null ? (
            <>
              <span className="font-medium text-foreground tabular-nums">
                {breakdown}
              </span>{' '}
              across completed files
            </>
          ) : (
            'Completed audio and video duration'
          )}
        </p>
      </div>

      <div className="flex flex-col divide-y divide-border">
        <div className="flex flex-1 items-center justify-between gap-4 px-6 py-5">
          <div className="flex items-center gap-2.5">
            <span
              className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground"
              aria-hidden="true"
            >
              <CheckCircleIcon className="size-4" />
            </span>
            <span className="text-sm font-medium text-muted-foreground">
              Completed files
            </span>
          </div>
          <span className="font-heading text-2xl font-semibold tracking-tight text-foreground tabular-nums">
            {completedFileCount}
          </span>
        </div>

        <div className="flex flex-1 items-center justify-between gap-4 px-6 py-5">
          <div className="flex items-center gap-2.5">
            <span
              className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground"
              aria-hidden="true"
            >
              <FolderSimpleIcon className="size-4" />
            </span>
            <span className="text-sm font-medium text-muted-foreground">
              Projects
            </span>
          </div>
          <span className="font-heading text-2xl font-semibold tracking-tight text-foreground tabular-nums">
            {projectCount}
          </span>
        </div>
      </div>
    </div>
  )
}
