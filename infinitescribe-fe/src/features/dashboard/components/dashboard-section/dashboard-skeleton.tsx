import { useTranslation } from 'react-i18next'

import { Skeleton } from '@/components/ui/skeleton'

export function DashboardSkeleton() {
  const { t } = useTranslation()

  return (
    <div
      className="flex flex-col gap-8"
      role="status"
      aria-label={t('dashboard.loadingLabel')}
    >
      <div className="grid grid-cols-1 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="flex flex-col gap-4 p-6 sm:col-span-2 sm:p-7">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-12 w-36" />
          <Skeleton className="h-4 w-48" />
        </div>
        <div className="flex flex-col divide-y divide-border">
          <div className="flex items-center justify-between px-6 py-5">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-7 w-10" />
          </div>
          <div className="flex items-center justify-between px-6 py-5">
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-7 w-10" />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <Skeleton className="h-5 w-24" />
        <div className="flex flex-col divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          {Array.from({ length: 3 }, (_, index) => (
            <div
              key={index}
              className="flex items-center justify-between gap-4 px-4 py-3.5"
            >
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-5 w-16" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
