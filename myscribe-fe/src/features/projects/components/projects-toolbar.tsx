import { useEffect, useRef, useState } from 'react'

import { SearchInput } from '@/components/common/search-input'
import { SelectInput } from '@/components/common/select-input'

import type { ProjectSort } from '../types/project'

const SEARCH_DEBOUNCE_MS = 300

const SORT_LABELS: readonly { value: ProjectSort; label: string }[] = [
  { value: 'name_asc', label: 'Name (A–Z)' },
  { value: 'name_desc', label: 'Name (Z–A)' },
  { value: 'created_desc', label: 'Newest first' },
  { value: 'created_asc', label: 'Oldest first' },
]

export interface ProjectsToolbarProps {
  q: string
  sort: ProjectSort
  onSearchChange: (q: string) => void
  onSortChange: (sort: ProjectSort) => void
}

export function ProjectsToolbar({
  q,
  sort,
  onSearchChange,
  onSortChange,
}: ProjectsToolbarProps) {
  const [inputValue, setInputValue] = useState(q)
  const [prevQ, setPrevQ] = useState(q)
  const latestOnSearchChange = useRef(onSearchChange)

  if (q !== prevQ) {
    setPrevQ(q)
    setInputValue(q)
  }

  useEffect(() => {
    latestOnSearchChange.current = onSearchChange
  }, [onSearchChange])

  useEffect(() => {
    if (inputValue === q) {
      return
    }

    const timer = window.setTimeout(() => {
      latestOnSearchChange.current(inputValue.trim() === '' ? '' : inputValue)
    }, SEARCH_DEBOUNCE_MS)

    return () => {
      window.clearTimeout(timer)
    }
  }, [inputValue, q])

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <SearchInput
        value={inputValue}
        onValueChange={setInputValue}
        ariaLabel="Search projects"
        placeholder="Search projects…"
        className="w-full sm:max-w-xs"
      />
      <div className="flex items-center gap-2.5">
        <span className="text-xs font-medium text-muted-foreground">
          Sort by
        </span>
        <SelectInput
          ariaLabel="Sort projects"
          value={sort}
          options={SORT_LABELS}
          onValueChange={onSortChange}
          align="end"
          triggerClassName="w-40 bg-card text-sm"
        />
      </div>
    </div>
  )
}
