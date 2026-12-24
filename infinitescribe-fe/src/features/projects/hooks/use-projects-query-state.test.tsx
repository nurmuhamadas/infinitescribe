import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter, useLocation, useNavigationType } from 'react-router'
import { describe, expect, it } from 'vitest'

import { useProjectsQueryState } from './use-projects-query-state'

function createRouterHarness(initialEntry = '/projects') {
  const observed = { search: '', navigationType: '' }

  function Observer({ children }: { children: ReactNode }) {
    const location = useLocation()
    const navigationType = useNavigationType()
    observed.search = location.search
    observed.navigationType = navigationType
    return <>{children}</>
  }

  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <MemoryRouter initialEntries={[initialEntry]}>
        <Observer>{children}</Observer>
      </MemoryRouter>
    )
  }

  return { observed, Wrapper }
}

describe('useProjectsQueryState', () => {
  it('provides defaults when URL has no query params', () => {
    const { Wrapper } = createRouterHarness('/projects')
    const { result } = renderHook(() => useProjectsQueryState(), {
      wrapper: Wrapper,
    })

    expect(result.current.q).toBe('')
    expect(result.current.sort).toBe('name_asc')
    expect(result.current.cursor).toBeNull()
  })

  it('discards cursor when search or sort changes and preserves sort on clearSearch', () => {
    const { observed, Wrapper } = createRouterHarness(
      '/projects?q=alpha&sort=created_desc&cursor=page2',
    )
    const { result } = renderHook(() => useProjectsQueryState(), {
      wrapper: Wrapper,
    })

    expect(result.current.q).toBe('alpha')
    expect(result.current.sort).toBe('created_desc')
    expect(result.current.cursor).toBe('page2')

    act(() => {
      result.current.setSearch('beta')
    })

    expect(observed.navigationType).toBe('REPLACE')
    expect(observed.search).toBe('?q=beta&sort=created_desc')
    expect(result.current.cursor).toBeNull()

    act(() => {
      result.current.setCursor('page3')
    })

    expect(observed.search).toBe('?q=beta&sort=created_desc&cursor=page3')

    act(() => {
      result.current.setSort('name_desc')
    })

    expect(observed.navigationType).toBe('REPLACE')
    expect(observed.search).toBe('?q=beta&sort=name_desc')
    expect(result.current.cursor).toBeNull()

    act(() => {
      result.current.setCursor('page4')
    })
    act(() => {
      result.current.clearSearch()
    })

    expect(observed.search).toBe('?sort=name_desc')
    expect(result.current.q).toBe('')
    expect(result.current.cursor).toBeNull()
  })
})
