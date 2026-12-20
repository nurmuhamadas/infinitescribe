import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { TooltipProvider } from '@/components/ui/tooltip'
import { THEME_STORAGE_KEY, ThemeProvider } from '@/providers'

import { AppLayout } from './app-layout'

const mockMatchMedia = (prefersDark: boolean) => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query === '(prefers-color-scheme: dark)' ? prefersDark : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })
}

const renderAppLayout = () => {
  return render(
    <ThemeProvider>
      <TooltipProvider>
        <MemoryRouter initialEntries={['/projects']}>
          <Routes>
            <Route element={<AppLayout />}>
              <Route path="/projects" element={<div>Projects Content</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </TooltipProvider>
    </ThemeProvider>,
  )
}

describe('AppLayout', () => {
  beforeEach(() => {
    window.localStorage.clear()
    document.documentElement.classList.remove('dark')
    mockMatchMedia(false)
  })

  it('renders the brand link to / and Projects nav item without Overview', () => {
    renderAppLayout()

    expect(screen.getByRole('link', { name: 'MyScribe' })).toHaveAttribute(
      'href',
      '/',
    )
    expect(screen.getByRole('link', { name: 'Projects' })).toHaveAttribute(
      'href',
      '/projects',
    )
    expect(
      screen.queryByRole('link', { name: /overview/i }),
    ).not.toBeInTheDocument()
  })

  it('renders the Theme Switcher button to the right of Projects and toggles theme', () => {
    renderAppLayout()

    const projectsLink = screen.getByRole('link', { name: 'Projects' })
    const themeButton = screen.getByRole('button', {
      name: 'Switch to dark theme',
    })

    expect(
      projectsLink.compareDocumentPosition(themeButton) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(document.documentElement).not.toHaveClass('dark')

    fireEvent.click(themeButton)

    expect(document.documentElement).toHaveClass('dark')
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
    expect(
      screen.getByRole('button', { name: 'Switch to light theme' }),
    ).toBeInTheDocument()

    fireEvent.click(
      screen.getByRole('button', { name: 'Switch to light theme' }),
    )

    expect(document.documentElement).not.toHaveClass('dark')
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light')
  })

  it('initializes the Theme Switcher from OS dark preference', () => {
    mockMatchMedia(true)

    renderAppLayout()

    expect(document.documentElement).toHaveClass('dark')
    expect(
      screen.getByRole('button', { name: 'Switch to light theme' }),
    ).toBeInTheDocument()
  })
})
