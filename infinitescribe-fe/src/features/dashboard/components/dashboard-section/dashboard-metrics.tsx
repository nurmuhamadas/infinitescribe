import {
  CheckCircleIcon,
  ClockIcon,
  FolderSimpleIcon,
} from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { useLocale } from '@/providers'

import { formatTranscribedHours } from '../../utils/format-transcribed-hours'

interface MetricRowProps {
  icon: ReactNode
  label: string
  value: string
}

function MetricRow({ icon, label, value }: MetricRowProps) {
  return (
    <div className="flex flex-1 items-center justify-between gap-4 px-6 py-5">
      <div className="flex items-center gap-2.5">
        <span
          className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground"
          aria-hidden="true"
        >
          {icon}
        </span>
        <span className="text-sm font-medium text-muted-foreground">
          {label}
        </span>
      </div>
      <span className="font-heading text-2xl font-semibold tracking-tight text-foreground tabular-nums">
        {value}
      </span>
    </div>
  )
}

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
  const { t } = useTranslation()
  const { locale, intlLocale } = useLocale()
  const numberFormatter = new Intl.NumberFormat(intlLocale)
  const { hours, breakdown } = formatTranscribedHours(
    completedDurationSeconds,
    locale,
  )

  return (
    <div className="grid grid-cols-1 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card sm:grid-cols-3 sm:divide-x sm:divide-y-0">
      <div className="relative flex flex-col justify-between gap-4 p-6 sm:col-span-2 sm:p-7">
        <span
          className="absolute inset-y-6 left-0 w-1 rounded-r-full bg-primary"
          aria-hidden="true"
        />
        <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <ClockIcon className="size-4 text-primary" aria-hidden="true" />
          <span>{t('dashboard.metrics.totalTranscribed')}</span>
        </div>
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
          <span className="font-heading text-4xl font-semibold tracking-tight text-foreground tabular-nums sm:text-5xl">
            {hours}
          </span>
          <span className="font-heading text-lg font-medium text-muted-foreground">
            {t('dashboard.metrics.hoursUnit')}
          </span>
        </div>
        <p className="text-sm text-muted-foreground">
          {breakdown !== null ? (
            <>
              <span className="font-medium text-foreground tabular-nums">
                {breakdown}
              </span>{' '}
              {t('dashboard.metrics.acrossCompletedFiles')}
            </>
          ) : (
            t('dashboard.metrics.defaultDurationNote')
          )}
        </p>
      </div>

      <div className="flex flex-col divide-y divide-border">
        <MetricRow
          icon={<CheckCircleIcon className="size-4" />}
          label={t('dashboard.metrics.completedFiles')}
          value={numberFormatter.format(completedFileCount)}
        />
        <MetricRow
          icon={<FolderSimpleIcon className="size-4" />}
          label={t('dashboard.metrics.projects')}
          value={numberFormatter.format(projectCount)}
        />
      </div>
    </div>
  )
}
