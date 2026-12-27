import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { TooltipProvider } from '@/components/ui/tooltip'
import { THEME_STORAGE_KEY, ThemeProvider } from '@/providers'
import { mockMatchMedia } from '@/test/mock-match-media'

import { AppLayout } from './app-layout'

interface LayoutHarnessComponents {
  AppLayout: typeof AppLayout
  ThemeProvider: typeof ThemeProvider
  TooltipProvider: typeof TooltipProvider
}

const renderAppLayout = (
  initialEntry = '/projects',
  components: LayoutHarnessComponents = {
    AppLayout,
    ThemeProvider,
    TooltipProvider,
  },
) => {
  const {
    AppLayout: LayoutComponent,
    ThemeProvider: ThemeProviderComponent,
    TooltipProvider: TooltipProviderComponent,
  } = components

  return render(
    <ThemeProviderComponent>
      <TooltipProviderComponent>
        <MemoryRouter initialEntries={[initialEntry]}>
          <Routes>
            <Route element={<LayoutComponent />}>
              <Route path="/projects" element={<div>Projects Content</div>} />
              <Route path="/settings" element={<div>Settings Content</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </TooltipProviderComponent>
    </ThemeProviderComponent>,
  )
}

describe('AppLayout', () => {
  beforeEach(() => {
    window.localStorage.clear()
    document.documentElement.classList.remove('dark')
    mockMatchMedia(false)
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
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

  it('renders the Docs link immediately after Projects with default URL and safe external attributes', () => {
    renderAppLayout()

    const projectsLink = screen.getByRole('link', { name: 'Projects' })
    const docsLink = screen.getByRole('link', { name: 'Docs' })
    const themeButton = screen.getByRole('button', {
      name: 'Switch to dark theme',
    })

    expect(projectsLink.nextElementSibling).toBe(docsLink)
    expect(
      docsLink.compareDocumentPosition(themeButton) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(docsLink).toHaveAttribute(
      'href',
      'https://infinitescribe.nurmuhamadas.dev/docs',
    )
    expect(docsLink).toHaveAttribute('target', '_blank')
    expect(docsLink).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('overrides the Docs link URL when VITE_DOCS_URL is set', async () => {
    vi.stubEnv('VITE_DOCS_URL', 'https://docs.example.com/guide')
    vi.resetModules()

    const [
      { AppLayout: ReloadedAppLayout },
      { ThemeProvider: ReloadedThemeProvider },
      { TooltipProvider: ReloadedTooltipProvider },
    ] = await Promise.all([
      import('./app-layout'),
      import('@/providers'),
      import('@/components/ui/tooltip'),
    ])

    renderAppLayout('/projects', {
      AppLayout: ReloadedAppLayout,
      ThemeProvider: ReloadedThemeProvider,
      TooltipProvider: ReloadedTooltipProvider,
    })

    expect(screen.getByRole('link', { name: 'Docs' })).toHaveAttribute(
      'href',
      'https://docs.example.com/guide',
    )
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
