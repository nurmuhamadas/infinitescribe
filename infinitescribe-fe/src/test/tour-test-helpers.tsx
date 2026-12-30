import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { expect, vi } from 'vitest'

import { TooltipProvider } from '@/components/ui/tooltip'
import { httpClient } from '@/lib/http-client'
import { markTourMilestoneSeen, TOUR_MILESTONES } from '@/lib/tour'
import { LocaleProvider, ThemeProvider } from '@/providers'
import { routes } from '@/routes'
import { createCapabilitiesFixture } from '@/test/system-capabilities-fixture'

export const mockHomeAndSettingsApi = () =>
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

export const renderRouteTree = (initialPath = '/') => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const memoryRouter = createMemoryRouter(routes, {
    initialEntries: [initialPath],
  })

  const renderResult = render(
    <QueryClientProvider client={queryClient}>
      <LocaleProvider>
        <ThemeProvider>
          <TooltipProvider>
            <RouterProvider router={memoryRouter} />
          </TooltipProvider>
        </ThemeProvider>
      </LocaleProvider>
    </QueryClientProvider>,
  )

  return { memoryRouter, ...renderResult }
}

export const getPopover = () =>
  document.querySelector<HTMLElement>('.driver-popover')

export const getPopoverTitle = () =>
  document.querySelector<HTMLElement>('.driver-popover-title')

export const getPopoverDescription = () =>
  document.querySelector<HTMLElement>('.driver-popover-description')

export const requireElement = (selector: string): Element => {
  const element = document.querySelector(selector)
  if (!element) {
    throw new Error(`Expected element matching "${selector}" to be present`)
  }
  return element
}

export const getNextButton = () => requireElement('.driver-popover-next-btn')

export const getCloseButton = () => requireElement('.driver-popover-close-btn')

export const waitForTourOpen = async () => {
  await waitFor(() => {
    expect(getPopover()).not.toBeNull()
    expect(document.querySelector('.driver-overlay path')).not.toBeNull()
  })
}

export const markAllTourMilestonesSeen = () => {
  for (const milestone of TOUR_MILESTONES) {
    markTourMilestoneSeen(milestone)
  }
}
