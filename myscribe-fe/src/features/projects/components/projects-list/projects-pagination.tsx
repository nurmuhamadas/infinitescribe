import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react'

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
  return (
    <nav
      aria-label="Projects pagination"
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
        Previous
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
        Next
        <CaretRightIcon data-icon="inline-end" aria-hidden="true" />
      </Button>
    </nav>
  )
}
