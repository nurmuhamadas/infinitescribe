import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { SearchInput } from '@/components/common/search-input'
import { SelectInput } from '@/components/common/select-input'

import type { ProjectSort } from '../types/project'

const SEARCH_DEBOUNCE_MS = 300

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
  const { t } = useTranslation()
  const [inputValue, setInputValue] = useState(q)
  const [prevQ, setPrevQ] = useState(q)
  const latestOnSearchChange = useRef(onSearchChange)

  const sortOptions = useMemo<{ value: ProjectSort; label: string }[]>(
    () => [
      { value: 'name_asc', label: t('projects.toolbar.sortOptions.name_asc') },
      {
        value: 'name_desc',
        label: t('projects.toolbar.sortOptions.name_desc'),
      },
      {
        value: 'created_desc',
        label: t('projects.toolbar.sortOptions.created_desc'),
      },
      {
        value: 'created_asc',
        label: t('projects.toolbar.sortOptions.created_asc'),
      },
    ],
    [t],
  )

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
        ariaLabel={t('projects.toolbar.searchAriaLabel')}
        placeholder={t('projects.toolbar.searchPlaceholder')}
        className="w-full sm:max-w-xs"
      />
      <div className="flex items-center gap-2.5">
        <span className="text-xs font-medium text-muted-foreground">
          {t('projects.toolbar.sortBy')}
        </span>
        <SelectInput
          ariaLabel={t('projects.toolbar.sortAriaLabel')}
          value={sort}
          options={sortOptions}
          onValueChange={onSortChange}
          align="end"
          triggerClassName="w-40 bg-card text-sm"
        />
      </div>
    </div>
  )
}
