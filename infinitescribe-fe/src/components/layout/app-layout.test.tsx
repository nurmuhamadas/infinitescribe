import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'

import { TooltipProvider } from '@/components/ui/tooltip'
import { THEME_STORAGE_KEY, ThemeProvider } from '@/providers'
import { mockMatchMedia } from '@/test/mock-match-media'

import { AppLayout } from './app-layout'

const renderAppLayout = (initialEntry = '/projects') => {
  return render(
    <ThemeProvider>
      <TooltipProvider>
        <MemoryRouter initialEntries={[initialEntry]}>
          <Routes>
            <Route element={<AppLayout />}>
              <Route path="/projects" element={<div>Projects Content</div>} />
              <Route path="/settings" element={<div>Settings Content</div>} />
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

    expect(
      screen.getByRole('link', { name: 'InfiniteScribe' }),
    ).toHaveAttribute('href', '/')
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

  it('shows a tooltip describing the theme toggle action on hover', async () => {
    renderAppLayout()

    const themeButton = screen.getByRole('button', {
      name: 'Switch to dark theme',
    })
    fireEvent.pointerMove(themeButton)
    fireEvent.mouseEnter(themeButton)

    expect(await screen.findByText('Switch to dark theme')).toBeInTheDocument()
  })

  it('renders the Settings link to the right of the Theme Switcher and navigates to /settings', () => {
    renderAppLayout()

    const themeButton = screen.getByRole('button', {
      name: 'Switch to dark theme',
    })
    const settingsLink = screen.getByRole('link', { name: 'Settings' })

    expect(settingsLink).toHaveAttribute('href', '/settings')
    expect(
      themeButton.compareDocumentPosition(settingsLink) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(settingsLink).not.toHaveAttribute('aria-current', 'page')

    fireEvent.click(settingsLink)

    expect(screen.getByText('Settings Content')).toBeInTheDocument()
    expect(settingsLink).toHaveAttribute('aria-current', 'page')
  })

  it('highlights the Settings link when rendered on /settings and shows a tooltip on hover', async () => {
    renderAppLayout('/settings')

    const settingsLink = screen.getByRole('link', { name: 'Settings' })
    expect(settingsLink).toHaveAttribute('aria-current', 'page')

    fireEvent.pointerMove(settingsLink)
    fireEvent.mouseEnter(settingsLink)

    expect(await screen.findByText('Settings')).toBeInTheDocument()
  })
})
