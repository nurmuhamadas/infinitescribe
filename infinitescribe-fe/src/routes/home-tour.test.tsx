import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { TooltipProvider } from '@/components/ui/tooltip'
import { httpClient } from '@/lib/http-client'
import {
  isTourMilestoneSeen,
  readTourState,
  TOUR_POPOVER_CLASS,
} from '@/lib/tour'
import { ThemeProvider } from '@/providers'
import { createCapabilitiesFixture } from '@/test/system-capabilities-fixture'

import { routes } from './index'

const mockHomeAndSettingsApi = () =>
  vi.spyOn(httpClient, 'get').mockImplementation((path: string) => {
    if (path === '/dashboard') {
      return Promise.resolve({
        completed_duration_seconds: 0,
        completed_file_count: 0,
        project_count: 0,
        recent_files: [],
      })
    }
    if (path === '/health') {
      return Promise.resolve({ status: 'ok' })
    }
    if (path === '/projects') {
      return Promise.resolve({ items: [], next_cursor: null })
    }
    return Promise.resolve(createCapabilitiesFixture())
  })

const renderRouteTree = (initialPath = '/') => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const memoryRouter = createMemoryRouter(routes, {
    initialEntries: [initialPath],
  })

  const renderResult = render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <RouterProvider router={memoryRouter} />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  )

  return { memoryRouter, ...renderResult }
}

const getPopover = () => document.querySelector<HTMLElement>('.driver-popover')
const getPopoverTitle = () =>
  document.querySelector<HTMLElement>('.driver-popover-title')
const getPopoverDescription = () =>
  document.querySelector<HTMLElement>('.driver-popover-description')

const requireElement = (selector: string): Element => {
  const element = document.querySelector(selector)
  if (!element) {
    throw new Error(`Expected element matching "${selector}" to be present`)
  }
  return element
}

const getNextButton = () => requireElement('.driver-popover-next-btn')
const getCloseButton = () => requireElement('.driver-popover-close-btn')

describe('Home (/) first-time navbar tour', () => {
  beforeEach(() => {
    window.localStorage.clear()
    mockHomeAndSettingsApi()
  })

  afterEach(() => {
    window.localStorage.clear()
    vi.restoreAllMocks()
  })

  it('auto-starts on /, walks Projects -> Docs -> Theme toggle -> Settings, and navigates to /settings via Open Settings', async () => {
    const { memoryRouter } = renderRouteTree('/')

    await waitFor(() => {
      expect(getPopover()).not.toBeNull()
    })

    // Step 1: Projects
    expect(getPopover()).toHaveClass(TOUR_POPOVER_CLASS)
    expect(getPopoverTitle()?.textContent).toBe('Projects')
    expect(document.querySelector('[data-tour="nav-projects"]')).toHaveClass(
      'driver-active-element',
    )

    // Step 2: Docs
    fireEvent.click(getNextButton())
    await waitFor(() => {
      expect(getPopoverTitle()?.textContent).toBe('Docs')
    })
    expect(document.querySelector('[data-tour="nav-docs"]')).toHaveClass(
      'driver-active-element',
    )

    // Step 3: Theme toggle
    fireEvent.click(getNextButton())
    await waitFor(() => {
      expect(getPopoverTitle()?.textContent).toBe('Theme toggle')
    })
    expect(document.querySelector('[data-tour="nav-theme"]')).toHaveClass(
      'driver-active-element',
    )

    // Step 4: Settings with "Open Settings" CTA
    fireEvent.click(getNextButton())
    await waitFor(() => {
      expect(getPopoverTitle()?.textContent).toBe('Settings')
    })
    expect(document.querySelector('[data-tour="nav-settings"]')).toHaveClass(
      'driver-active-element',
    )
    expect(getPopoverDescription()?.textContent).toMatch(/Transcription Model/)
    expect(getPopoverDescription()?.textContent).toMatch(/File/)
    expect(getNextButton().textContent).toBe('Open Settings')

    // Complete via "Open Settings"
    fireEvent.click(getNextButton())

    await waitFor(() => {
      expect(memoryRouter.state.location.pathname).toBe('/settings')
    })
    expect(
      screen.getByRole('heading', { level: 1, name: 'Settings' }),
    ).toBeInTheDocument()
    expect(getPopover()).toBeNull()
    expect(document.querySelector('.driver-overlay')).toBeNull()
    expect(readTourState()).toEqual({ home: true })
    expect(isTourMilestoneSeen('settings')).toBe(false)
  })

  it('marks only home seen on close button click even on the final step, stays on /, and does not replay on revisit', async () => {
    const { memoryRouter, unmount } = renderRouteTree('/')

    await waitFor(() => {
      expect(getPopover()).not.toBeNull()
    })

    // Advance to the final Settings step to ensure closing never triggers Open Settings navigation.
    fireEvent.click(getNextButton())
    await waitFor(() => {
      expect(getPopoverTitle()?.textContent).toBe('Docs')
    })
    fireEvent.click(getNextButton())
    await waitFor(() => {
      expect(getPopoverTitle()?.textContent).toBe('Theme toggle')
    })
    fireEvent.click(getNextButton())
    await waitFor(() => {
      expect(getPopoverTitle()?.textContent).toBe('Settings')
    })

    fireEvent.click(getCloseButton())

    await waitFor(() => {
      expect(getPopover()).toBeNull()
    })
    expect(memoryRouter.state.location.pathname).toBe('/')
    expect(readTourState()).toEqual({ home: true })
    expect(isTourMilestoneSeen('settings')).toBe(false)

    unmount()

    // Revisiting / must not replay the tour.
    renderRouteTree('/')
    await waitFor(() => {
      expect(screen.getByText('InfiniteScribe')).toBeInTheDocument()
    })
    expect(getPopover()).toBeNull()
  })

  it('marks only home seen on Escape key and stays on /', async () => {
    const { memoryRouter } = renderRouteTree('/')

    await waitFor(() => {
      expect(getPopover()).not.toBeNull()
    })

    fireEvent.keyUp(window, { key: 'Escape' })

    await waitFor(() => {
      expect(getPopover()).toBeNull()
    })
    expect(memoryRouter.state.location.pathname).toBe('/')
    expect(readTourState()).toEqual({ home: true })
  })

  it('marks only home seen on backdrop click and stays on /', async () => {
    const { memoryRouter } = renderRouteTree('/')

    await waitFor(() => {
      expect(getPopover()).not.toBeNull()
    })

    fireEvent.click(requireElement('.driver-overlay path'))

    await waitFor(() => {
      expect(getPopover()).toBeNull()
    })
    expect(memoryRouter.state.location.pathname).toBe('/')
    expect(readTourState()).toEqual({ home: true })
  })

  it('destroys the active tour cleanly with no leftover overlay DOM when navigating away', async () => {
    const { memoryRouter } = renderRouteTree('/')

    await waitFor(() => {
      expect(getPopover()).not.toBeNull()
    })
    expect(document.querySelector('.driver-overlay')).not.toBeNull()

    await act(async () => {
      await memoryRouter.navigate('/projects')
    })

    await waitFor(() => {
      expect(memoryRouter.state.location.pathname).toBe('/projects')
    })
    expect(getPopover()).toBeNull()
    expect(document.querySelector('.driver-overlay')).toBeNull()
    expect(document.body).not.toHaveClass('driver-active')
  })
})
