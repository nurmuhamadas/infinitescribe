import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'

interface ProjectsPaginationProps {
  prevCursor: string | null
  nextCursor: string | null
  onPageChange: (cursor: string | null) => void
}

export function ProjectsPagination({
  prevCursor,
  nextCursor,
  onPageChange,
}: ProjectsPaginationProps) {
  const { t } = useTranslation()

  return (
    <nav
      aria-label={t('projects.pagination.ariaLabel')}
      className="flex items-center justify-end gap-2"
    >
      <Button
        type="button"
        variant="outline"
        disabled={prevCursor === null}
        onClick={() => {
          if (prevCursor !== null) {
            onPageChange(prevCursor)
          }
        }}
      >
        <CaretLeftIcon data-icon="inline-start" aria-hidden="true" />
        {t('projects.pagination.previous')}
      </Button>
      <Button
        type="button"
        variant="outline"
        disabled={nextCursor === null}
        onClick={() => {
          if (nextCursor !== null) {
            onPageChange(nextCursor)
          }
        }}
      >
        {t('projects.pagination.next')}
        <CaretRightIcon data-icon="inline-end" aria-hidden="true" />
      </Button>
    </nav>
  )
}
