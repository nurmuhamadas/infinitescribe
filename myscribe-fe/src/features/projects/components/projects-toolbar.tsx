import { useEffect, useRef, useState } from 'react'
import { MagnifyingGlassIcon } from '@phosphor-icons/react'

import { Input } from '@/components/ui/input'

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
      <div className="relative w-full sm:max-w-xs">
        <MagnifyingGlassIcon
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          aria-label="Search projects"
          placeholder="Search projects…"
          value={inputValue}
          onChange={(event) => {
            setInputValue(event.target.value)
          }}
          className="h-8 pl-8"
        />
      </div>
      <div className="flex items-center gap-2">
        <label
          htmlFor="projects-sort"
          className="text-xs font-medium text-muted-foreground"
        >
          Sort by
        </label>
        <select
          id="projects-sort"
          aria-label="Sort projects"
          value={sort}
          onChange={(event) => {
            onSortChange(event.target.value as ProjectSort)
          }}
          className="h-8 rounded-md border border-input bg-input/20 px-2.5 text-xs text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 dark:bg-input/30"
        >
          {SORT_LABELS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}
