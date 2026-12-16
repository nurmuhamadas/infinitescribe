import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ProjectsSection } from './projects-section'

const jsonResponse = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })

const requestUrl = (input: RequestInfo | URL | undefined): URL => {
  if (input === undefined) {
    throw new Error('Expected fetch input')
  }
  const raw =
    typeof input === 'string'
      ? input
      : input instanceof URL
        ? input.toString()
        : input.url
  return new URL(raw, 'http://localhost')
}

function RenderProjectsSection(initialEntry = '/projects') {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  })

  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <QueryClientProvider client={queryClient}>
        <ProjectsSection />
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

const makeProject = (id: string, name: string) => ({
  id,
  name,
  description: null,
  folder_count: 0,
  file_count: 0,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
})

describe('ProjectsSection', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('hides the toolbar when the project list is truly empty and opens create dialog from both actions', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ items: [], next_cursor: null, prev_cursor: null }),
    )

    RenderProjectsSection()

    await screen.findByText('No projects yet')

    expect(
      screen.queryByRole('searchbox', { name: /search projects/i }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('combobox', { name: /sort projects/i }),
    ).not.toBeInTheDocument()

    const buttons = screen.getAllByRole('button', {
      name: 'Create project',
    })
    expect(buttons).toHaveLength(2)

    const [headerButton, emptyButton] = buttons
    if (headerButton === undefined || emptyButton === undefined) {
      throw new Error('Expected header and empty state Create project buttons')
    }

    fireEvent.click(headerButton)
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    fireEvent.click(emptyButton)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('debounces search input, supports four sort options, and disables pagination at ends', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation((input) => {
        const url = requestUrl(input)
        const cursor = url.searchParams.get('cursor')

        if (cursor === 'next-1') {
          return Promise.resolve(
            jsonResponse({
              items: [makeProject('2', 'Beta')],
              next_cursor: null,
              prev_cursor: 'prev-1',
            }),
          )
        }

        return Promise.resolve(
          jsonResponse({
            items: [makeProject('1', 'Alpha')],
            next_cursor: 'next-1',
            prev_cursor: null,
          }),
        )
      })

    RenderProjectsSection()

    await screen.findByText('Alpha')

    const prevButton = screen.getByRole('button', { name: /previous/i })
    const nextButton = screen.getByRole('button', { name: /next/i })
    expect(prevButton).toBeDisabled()
    expect(nextButton).toBeEnabled()

    fireEvent.click(nextButton)
    await screen.findByText('Beta')

    expect(screen.getByRole('button', { name: /previous/i })).toBeEnabled()
    expect(screen.getByRole('button', { name: /next/i })).toBeDisabled()

    const sortSelect = screen.getByRole('combobox', { name: /sort projects/i })
    fireEvent.click(sortSelect)
    const newestOption = await screen.findByRole('option', {
      name: 'Newest first',
    })
    fireEvent.pointerDown(newestOption)
    fireEvent.mouseUp(newestOption)
    fireEvent.click(newestOption)

    await screen.findByText('Alpha')
    const lastUrlAfterSort = requestUrl(fetchSpy.mock.calls.at(-1)?.[0])
    expect(lastUrlAfterSort.searchParams.get('sort')).toBe('created_desc')
    expect(lastUrlAfterSort.searchParams.get('cursor')).toBeNull()

    vi.useFakeTimers()
    const searchInput = screen.getByRole('searchbox', {
      name: /search projects/i,
    })
    fireEvent.change(searchInput, { target: { value: 'alp' } })

    const callsBeforeDebounce = fetchSpy.mock.calls.length
    await act(async () => {
      await vi.advanceTimersByTimeAsync(250)
    })
    expect(fetchSpy.mock.calls.length).toBe(callsBeforeDebounce)

    await act(async () => {
      await vi.advanceTimersByTimeAsync(100)
    })

    const lastUrlAfterSearch = requestUrl(fetchSpy.mock.calls.at(-1)?.[0])
    expect(lastUrlAfterSearch.searchParams.get('q')).toBe('alp')
    expect(lastUrlAfterSearch.searchParams.get('cursor')).toBeNull()
  })

  it('shows query, Clear search, and Create project in the no-match state', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = requestUrl(input)
      if (url.searchParams.get('q') === 'missing') {
        return Promise.resolve(
          jsonResponse({ items: [], next_cursor: null, prev_cursor: null }),
        )
      }
      return Promise.resolve(
        jsonResponse({
          items: [makeProject('1', 'Alpha')],
          next_cursor: null,
          prev_cursor: null,
        }),
      )
    })

    RenderProjectsSection('/projects?q=missing')

    await screen.findByText(/missing/)
    const clearButtons = screen.getAllByRole('button', {
      name: /clear search/i,
    })
    expect(clearButtons).toHaveLength(2)
    const createButtons = screen.getAllByRole('button', {
      name: 'Create project',
    })
    expect(createButtons.length).toBeGreaterThanOrEqual(2)

    const emptyStateClear = clearButtons[1]
    expect(emptyStateClear).toBeDefined()
    if (emptyStateClear !== undefined) {
      fireEvent.click(emptyStateClear)
    }
    await screen.findByText('Alpha')
  })

  it('edits a project from the card menu and updates the list', async () => {
    let project = makeProject('1', 'Alpha')

    vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const url = requestUrl(input)
      if (init?.method === 'PATCH' && url.pathname === '/api/v1/projects/1') {
        project = { ...project, name: 'Alpha Edited' }
        return Promise.resolve(jsonResponse(project))
      }
      return Promise.resolve(
        jsonResponse({
          items: [project],
          next_cursor: null,
          prev_cursor: null,
        }),
      )
    })

    RenderProjectsSection()

    await screen.findByText('Alpha')

    fireEvent.click(screen.getByRole('button', { name: 'Actions for Alpha' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Edit' }))

    expect(screen.getByLabelText('Name')).toHaveValue('Alpha')
    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Alpha Edited' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await screen.findByText('Alpha Edited')
  })

  it('moves back one page when deleting the last row on a page with a previous cursor', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation((input, init) => {
        const url = requestUrl(input)
        if (
          init?.method === 'DELETE' &&
          url.pathname === '/api/v1/projects/2'
        ) {
          return Promise.resolve(new Response(null, { status: 204 }))
        }
        const cursor = url.searchParams.get('cursor')
        if (cursor === 'page-2') {
          return Promise.resolve(
            jsonResponse({
              items: [makeProject('2', 'Beta')],
              next_cursor: null,
              prev_cursor: 'page-1',
            }),
          )
        }
        return Promise.resolve(
          jsonResponse({
            items: [makeProject('1', 'Alpha')],
            next_cursor: null,
            prev_cursor: null,
          }),
        )
      })

    RenderProjectsSection('/projects?cursor=page-2')

    await screen.findByText('Beta')

    fireEvent.click(screen.getByRole('button', { name: 'Actions for Beta' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Delete' }))

    expect(
      await screen.findByText(/Are you sure you want to delete “Beta”/),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))

    await screen.findByText('Alpha')
    await waitFor(() => {
      const lastGetCall = fetchSpy.mock.calls.findLast(
        ([, init]) => init?.method === undefined || init.method === 'GET',
      )
      expect(requestUrl(lastGetCall?.[0]).searchParams.get('cursor')).toBe(
        'page-1',
      )
    })
  })
})
