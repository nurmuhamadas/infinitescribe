import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter, useLocation, useNavigationType } from 'react-router'
import { describe, expect, it } from 'vitest'

import { enumParam, stringParam, useQueryState } from './use-query-state'

const testSchema = {
  q: stringParam(''),
  sort: enumParam(['asc', 'desc'] as const, 'asc'),
  cursor: stringParam(null),
}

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

describe('useQueryState', () => {
  it('returns defaults when URL params are absent', () => {
    const { Wrapper } = createRouterHarness('/projects')
    const { result } = renderHook(() => useQueryState(testSchema), {
      wrapper: Wrapper,
    })

    expect(result.current[0]).toEqual({
      q: '',
      sort: 'asc',
      cursor: null,
    })
  })

  it('reads existing params and falls back on invalid enum values', () => {
    const { Wrapper } = createRouterHarness(
      '/projects?q=alpha&sort=desc&cursor=abc',
    )
    const { result } = renderHook(() => useQueryState(testSchema), {
      wrapper: Wrapper,
    })

    expect(result.current[0]).toEqual({
      q: 'alpha',
      sort: 'desc',
      cursor: 'abc',
    })

    const { Wrapper: InvalidWrapper } = createRouterHarness(
      '/projects?sort=bogus',
    )
    const { result: invalidResult } = renderHook(
      () => useQueryState(testSchema),
      { wrapper: InvalidWrapper },
    )

    expect(invalidResult.current[0].sort).toBe('asc')
  })

  it('writes params using replace semantics, omits defaults, and preserves unrelated params', () => {
    const { observed, Wrapper } = createRouterHarness('/projects?view=grid')
    const { result } = renderHook(() => useQueryState(testSchema), {
      wrapper: Wrapper,
    })

    act(() => {
      result.current[1]({ q: 'beta', sort: 'desc', cursor: 'c1' })
    })

    expect(observed.navigationType).toBe('REPLACE')
    expect(observed.search).toBe('?view=grid&q=beta&sort=desc&cursor=c1')
    expect(result.current[0]).toEqual({
      q: 'beta',
      sort: 'desc',
      cursor: 'c1',
    })

    act(() => {
      result.current[1]({ q: '', sort: 'asc' })
    })

    expect(observed.navigationType).toBe('REPLACE')
    expect(observed.search).toBe('?view=grid&cursor=c1')
  })

  it('resets only schema keys while keeping unrelated params', () => {
    const { observed, Wrapper } = createRouterHarness(
      '/projects?view=grid&q=beta&sort=desc&cursor=c1',
    )
    const { result } = renderHook(() => useQueryState(testSchema), {
      wrapper: Wrapper,
    })

    act(() => {
      result.current[2]()
    })

    expect(observed.navigationType).toBe('REPLACE')
    expect(observed.search).toBe('?view=grid')
    expect(result.current[0]).toEqual({
      q: '',
      sort: 'asc',
      cursor: null,
    })
  })
})
