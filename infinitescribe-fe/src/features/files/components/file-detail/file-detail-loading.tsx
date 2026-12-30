import { useTranslation } from 'react-i18next'

import { Skeleton } from '@/components/ui/skeleton'

export function FileDetailLoading() {
  const { t } = useTranslation()
  return (
    <div
      role="status"
      aria-label={t('files.loadingFile')}
      className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-6 py-8"
    >
      <Skeleton className="h-4 w-56" />
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-2.5">
          <Skeleton className="h-8 w-72" />
          <Skeleton className="h-4 w-96" />
        </div>
        <Skeleton className="size-8 rounded-md" />
      </div>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-16 w-full rounded-xl" />
      </div>
    </div>
  )
}
