import { useEffect, useRef, useState } from 'react'

import { SearchInput } from '@/components/common/search-input'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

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

  const selectedSortLabel =
    SORT_LABELS.find((option) => option.value === sort)?.label ?? 'Name (A–Z)'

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
        <Select
          value={sort}
          onValueChange={(value) => {
            if (value !== null) {
              onSortChange(value)
            }
          }}
        >
          <SelectTrigger
            aria-label="Sort projects"
            className="w-40 bg-card text-sm"
          >
            <SelectValue>{selectedSortLabel}</SelectValue>
          </SelectTrigger>
          <SelectContent align="end">
            <SelectGroup>
              {SORT_LABELS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
