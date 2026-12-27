import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { expect } from 'vitest'

import { TooltipProvider } from '@/components/ui/tooltip'
import { markTourMilestoneSeen, TOUR_MILESTONES } from '@/lib/tour'
import { ThemeProvider } from '@/providers'
import { routes } from '@/routes'

export const renderRouteTree = (initialPath = '/') => {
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
