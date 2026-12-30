import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it, vi } from 'vitest'

import { TooltipProvider } from '@/components/ui/tooltip'
import { httpClient } from '@/lib/http-client'
import { LocaleProvider, ThemeProvider } from '@/providers'
import {
  createCapabilitiesFixture,
  DEFAULT_WHISPER_CACHE_DIR,
} from '@/test/system-capabilities-fixture'

import { routes } from './index'

describe('routes', () => {
  it('renders NotFound inside AppLayout for unknown routes', () => {
    const memoryRouter = createMemoryRouter(routes, {
      initialEntries: ['/unknown-route'],
    })

    render(
      <LocaleProvider>
        <ThemeProvider>
          <TooltipProvider>
            <RouterProvider router={memoryRouter} />
          </TooltipProvider>
        </ThemeProvider>
      </LocaleProvider>,
    )

    expect(screen.getByText('InfiniteScribe')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Page not found' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /back to projects/i }),
    ).toHaveAttribute('href', '/projects')
  })

  it('renders Settings inside AppLayout for /settings', async () => {
    vi.spyOn(httpClient, 'get').mockResolvedValue(
      createCapabilitiesFixture({
        models: [
          { name: 'tiny', available: false },
          { name: 'base', available: true },
          { name: 'small', available: false },
          { name: 'medium', available: false },
          { name: 'large-v3', available: false },
          { name: 'large-v3-turbo', available: false },
        ],
      }),
    )
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    const memoryRouter = createMemoryRouter(routes, {
      initialEntries: ['/settings'],
    })

    render(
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

    expect(screen.getByText('InfiniteScribe')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 1, name: 'Settings' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(
      await screen.findByText(DEFAULT_WHISPER_CACHE_DIR),
    ).toBeInTheDocument()

    // Two-way sync between navbar Theme Switcher and Settings Appearance radios.
    const darkRadio = screen.getByRole('radio', { name: /Dark/i })
    const lightRadio = screen.getByRole('radio', { name: /Light/i })
    expect(lightRadio).toHaveAttribute('aria-checked', 'true')

    fireEvent.click(
      screen.getByRole('button', { name: 'Switch to dark theme' }),
    )
    expect(darkRadio).toHaveAttribute('aria-checked', 'true')

    fireEvent.click(lightRadio)
    expect(
      screen.getByRole('button', { name: 'Switch to dark theme' }),
    ).toBeInTheDocument()
  })
})
