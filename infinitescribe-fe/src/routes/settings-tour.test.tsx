import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { httpClient } from '@/lib/http-client'
import {
  isTourMilestoneSeen,
  readTourState,
  TOUR_POPOVER_CLASS,
} from '@/lib/tour'
import { createCapabilitiesFixture } from '@/test/system-capabilities-fixture'
import {
  getCloseButton,
  getNextButton,
  getPopover,
  getPopoverDescription,
  getPopoverTitle,
  renderRouteTree,
  requireElement,
  waitForTourOpen,
} from '@/test/tour-test-helpers'

const mockTourRoutesApi = () =>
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

describe('Settings (/settings) first-time tour', () => {
  beforeEach(() => {
    window.localStorage.clear()
    mockTourRoutesApi()
  })

  afterEach(() => {
    window.localStorage.clear()
    vi.restoreAllMocks()
  })

  it('auto-starts on /settings, walks all 4 sections in order, calls out downloading a Transcription Model, and persists only settings on completion', async () => {
    renderRouteTree('/settings')

    await waitFor(() => {
      expect(getPopover()).not.toBeNull()
    })

    // Step 1: Appearance
    expect(getPopover()).toHaveClass(TOUR_POPOVER_CLASS)
    expect(getPopoverTitle()?.textContent).toBe('Appearance')
    expect(
      document.querySelector('[data-tour="settings-appearance"]'),
    ).toHaveClass('driver-active-element')

    // Step 2: Transcription Defaults
    fireEvent.click(getNextButton())
    await waitFor(() => {
      expect(getPopoverTitle()?.textContent).toBe('Transcription Defaults')
    })
    expect(
      document.querySelector('[data-tour="settings-defaults"]'),
    ).toHaveClass('driver-active-element')

    // Step 3: Transcription Models
    fireEvent.click(getNextButton())
    await waitFor(() => {
      expect(getPopoverTitle()?.textContent).toBe('Transcription Models')
    })
    expect(document.querySelector('[data-tour="settings-models"]')).toHaveClass(
      'driver-active-element',
    )
    expect(getPopoverDescription()?.textContent).toMatch(/Transcription Model/)
    expect(getPopoverDescription()?.textContent).toMatch(/File/)
    expect(getPopoverDescription()?.textContent).toMatch(/download/i)

    // Step 4: System Requirements & Runtime
    fireEvent.click(getNextButton())
    await waitFor(() => {
      expect(getPopoverTitle()?.textContent).toBe(
        'System Requirements & Runtime',
      )
    })
    expect(document.querySelector('[data-tour="settings-system"]')).toHaveClass(
      'driver-active-element',
    )

    // Complete tour
    fireEvent.click(getNextButton())
    await waitFor(() => {
      expect(getPopover()).toBeNull()
    })
    expect(document.querySelector('.driver-overlay')).toBeNull()
    expect(
      screen.getByRole('heading', { level: 1, name: 'Settings' }),
    ).toBeInTheDocument()
    expect(readTourState()).toEqual({ settings: true })
    expect(isTourMilestoneSeen('home')).toBe(false)
    expect(isTourMilestoneSeen('projectCreateFolder')).toBe(false)
  })

  it('hands off end-to-end from the Home tour Open Settings button into the 4-step Settings tour', async () => {
    const { memoryRouter } = renderRouteTree('/')

    await waitForTourOpen()
    expect(getPopoverTitle()?.textContent).toBe('Projects')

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
    expect(getNextButton().textContent).toBe('Open Settings')

    fireEvent.click(getNextButton())

    await waitFor(() => {
      expect(memoryRouter.state.location.pathname).toBe('/settings')
    })
    await waitFor(() => {
      expect(getPopoverTitle()?.textContent).toBe('Appearance')
    })
    expect(readTourState()).toEqual({ home: true })
    expect(isTourMilestoneSeen('settings')).toBe(false)

    // Walk through the Settings tour and complete it
    fireEvent.click(getNextButton())
    await waitFor(() => {
      expect(getPopoverTitle()?.textContent).toBe('Transcription Defaults')
    })

    fireEvent.click(getNextButton())
    await waitFor(() => {
      expect(getPopoverTitle()?.textContent).toBe('Transcription Models')
    })

    fireEvent.click(getNextButton())
    await waitFor(() => {
      expect(getPopoverTitle()?.textContent).toBe(
        'System Requirements & Runtime',
      )
    })

    fireEvent.click(getNextButton())
    await waitFor(() => {
      expect(getPopover()).toBeNull()
    })
    expect(readTourState()).toEqual({ home: true, settings: true })
    expect(isTourMilestoneSeen('projectCreateFolder')).toBe(false)
  })

  it('marks only settings seen on close button click and does not replay on revisit', async () => {
    const { unmount } = renderRouteTree('/settings')

    await waitForTourOpen()
    expect(getPopoverTitle()?.textContent).toBe('Appearance')

    fireEvent.click(getCloseButton())

    await waitFor(() => {
      expect(getPopover()).toBeNull()
    })
    expect(readTourState()).toEqual({ settings: true })
    expect(isTourMilestoneSeen('home')).toBe(false)

    unmount()

    renderRouteTree('/settings')
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { level: 1, name: 'Settings' }),
      ).toBeInTheDocument()
    })
    expect(getPopover()).toBeNull()
  })

  it('marks only settings seen on Escape key', async () => {
    renderRouteTree('/settings')

    await waitForTourOpen()

    fireEvent.keyUp(window, { key: 'Escape' })

    await waitFor(() => {
      expect(getPopover()).toBeNull()
    })
    expect(readTourState()).toEqual({ settings: true })
    expect(isTourMilestoneSeen('home')).toBe(false)
  })

  it('marks only settings seen on backdrop click', async () => {
    renderRouteTree('/settings')

    await waitForTourOpen()

    fireEvent.click(requireElement('.driver-overlay path'))

    await waitFor(() => {
      expect(getPopover()).toBeNull()
    })
    expect(readTourState()).toEqual({ settings: true })
    expect(isTourMilestoneSeen('home')).toBe(false)
  })

  it('destroys the active tour cleanly with no leftover overlay DOM when navigating away without marking settings seen', async () => {
    const { memoryRouter } = renderRouteTree('/settings')

    await waitForTourOpen()

    await act(async () => {
      await memoryRouter.navigate('/projects')
    })

    await waitFor(() => {
      expect(memoryRouter.state.location.pathname).toBe('/projects')
    })
    expect(getPopover()).toBeNull()
    expect(document.querySelector('.driver-overlay')).toBeNull()
    expect(document.body).not.toHaveClass('driver-active')
    expect(isTourMilestoneSeen('settings')).toBe(false)
  })
})
