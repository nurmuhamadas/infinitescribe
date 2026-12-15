import { useCallback } from 'react'

import { enumParam, stringParam, useQueryState } from '@/hooks/use-query-state'

import { PROJECT_SORT_OPTIONS, type ProjectSort } from '../types/project'

const projectsQuerySchema = {
  q: stringParam(''),
  sort: enumParam(PROJECT_SORT_OPTIONS, 'name_asc'),
  cursor: stringParam(null),
}

/** Composes URL-backed search, sort, and cursor state for the Projects list. */
export function useProjectsQueryState() {
  const [state, setState] = useQueryState(projectsQuerySchema)

  const setSearch = useCallback(
    (q: string) => {
      setState({ q, cursor: null })
    },
    [setState],
  )

  const setSort = useCallback(
    (sort: ProjectSort) => {
      setState({ sort, cursor: null })
    },
    [setState],
  )

  const setCursor = useCallback(
    (cursor: string | null) => {
      setState({ cursor })
    },
    [setState],
  )

  const clearSearch = useCallback(() => {
    setState({ q: '', cursor: null })
  }, [setState])

  return {
    q: state.q,
    sort: state.sort,
    cursor: state.cursor,
    setSearch,
    setSort,
    setCursor,
    clearSearch,
  }
}
