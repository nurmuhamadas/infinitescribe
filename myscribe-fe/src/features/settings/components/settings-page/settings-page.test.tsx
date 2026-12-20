import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { TooltipProvider } from '@/components/ui/tooltip'
import { type SystemCapabilities, TRANSCRIPTION_MODELS } from '@/features/files'
import { httpClient } from '@/lib/http-client'
import { THEME_STORAGE_KEY, ThemeProvider } from '@/providers'
import { mockMatchMedia } from '@/test/mock-match-media'

import { SettingsPage } from './settings-page'

const CACHE_DIR = '/home/dev/.cache/huggingface/hub'

const createCapabilitiesFixture = (
  overrides: Partial<SystemCapabilities> = {},
): SystemCapabilities => ({
  ffmpeg_available: true,
  whisper_cache_dir: CACHE_DIR,
  models: [
    { name: 'tiny', available: false },
    { name: 'base', available: true },
    { name: 'small', available: true },
    { name: 'medium', available: false },
    { name: 'large-v3', available: false },
    { name: 'large-v3-turbo', available: false },
  ],
  ...overrides,
})

const renderSettingsPage = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <SettingsPage />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  )
}

const setUserAgent = (userAgent: string) => {
  Object.defineProperty(window.navigator, 'userAgent', {
    value: userAgent,
    configurable: true,
  })
}

describe('SettingsPage', () => {
  const originalUserAgent = window.navigator.userAgent

  beforeEach(() => {
    window.localStorage.clear()
    document.documentElement.classList.remove('dark')
    mockMatchMedia(false)
    setUserAgent(originalUserAgent)
  })

  afterEach(() => {
    vi.restoreAllMocks()
    setUserAgent(originalUserAgent)
  })

  it('lists all six Transcription Models with status badges and active cache directory', async () => {
    vi.spyOn(httpClient, 'get').mockResolvedValue(createCapabilitiesFixture())

    renderSettingsPage()

    expect(await screen.findByText(CACHE_DIR)).toBeInTheDocument()
    expect(screen.getByText('2 of 6 installed')).toBeInTheDocument()

    for (const model of TRANSCRIPTION_MODELS) {
      expect(screen.getByText(model)).toBeInTheDocument()
    }

    const baseRow = screen.getByText('base').closest('tr')
    const mediumRow = screen.getByText('medium').closest('tr')
    expect(baseRow).not.toBeNull()
    expect(mediumRow).not.toBeNull()
    expect(within(baseRow as HTMLElement).getByText('Installed')).toBeVisible()
    expect(within(mediumRow as HTMLElement).getByText('Missing')).toBeVisible()
  })

  it('refetches capabilities when Refresh is clicked so newly installed models appear', async () => {
    const getSpy = vi
      .spyOn(httpClient, 'get')
      .mockResolvedValueOnce(createCapabilitiesFixture())
      .mockResolvedValueOnce(
        createCapabilitiesFixture({
          models: [
            { name: 'tiny', available: false },
            { name: 'base', available: true },
            { name: 'small', available: true },
            { name: 'medium', available: true },
            { name: 'large-v3', available: false },
            { name: 'large-v3-turbo', available: false },
          ],
        }),
      )

    renderSettingsPage()

    await screen.findByText(CACHE_DIR)
    expect(
      within(screen.getByText('medium').closest('tr') as HTMLElement).getByText(
        'Missing',
      ),
    ).toBeVisible()

    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }))

    expect(
      await within(
        screen.getByText('medium').closest('tr') as HTMLElement,
      ).findByText('Installed'),
    ).toBeVisible()
    expect(getSpy).toHaveBeenCalledTimes(2)
    expect(getSpy).toHaveBeenCalledWith('/system/capabilities')
  })

  it('opens an OS-tabbed install dialog auto-selected from user agent with copyable commands', async () => {
    setUserAgent(
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/537.36',
    )
    const writeTextMock = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(window.navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    })
    vi.spyOn(httpClient, 'get').mockResolvedValue(createCapabilitiesFixture())

    renderSettingsPage()

    await screen.findByText(CACHE_DIR)

    const mediumRow = screen.getByText('medium').closest('tr') as HTMLElement
    fireEvent.click(
      within(mediumRow).getByRole('button', { name: 'How to install' }),
    )

    const dialog = await screen.findByRole('dialog')
    expect(
      within(dialog).getByRole('heading', { name: /Install medium model/i }),
    ).toBeInTheDocument()

    // Auto-selects macOS from userAgent.
    expect(within(dialog).getByRole('tab', { name: 'macOS' })).toHaveAttribute(
      'aria-selected',
      'true',
    )

    expect(
      within(dialog).getByText('hf download Systran/faster-whisper-medium'),
    ).toBeInTheDocument()
    expect(within(dialog).getByText(CACHE_DIR)).toBeInTheDocument()
    expect(
      within(dialog).getAllByText(/MYSCRIBE_WHISPER_CACHE_DIR/).length,
    ).toBeGreaterThan(0)
    expect(within(dialog).getByText(/click/i)).toHaveTextContent('Refresh')

    const [firstCopyButton] = within(dialog).getAllByRole('button', {
      name: 'Copy command',
    })
    if (!firstCopyButton) {
      throw new Error('Expected a copy command button')
    }
    fireEvent.click(firstCopyButton)
    expect(writeTextMock).toHaveBeenCalledWith(
      'hf download Systran/faster-whisper-medium',
    )
    expect(
      await within(dialog).findByRole('button', { name: 'Copied' }),
    ).toBeInTheDocument()

    // Switching to Windows tab displays PowerShell guidance.
    fireEvent.click(within(dialog).getByRole('tab', { name: 'Windows' }))
    expect(
      await within(dialog).findByText(/Run either command in PowerShell/i),
    ).toBeInTheDocument()
  })

  it('auto-selects the Windows tab on Windows user agents', async () => {
    setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36')
    vi.spyOn(httpClient, 'get').mockResolvedValue(createCapabilitiesFixture())

    renderSettingsPage()
    await screen.findByText(CACHE_DIR)

    const tinyRow = screen.getByText('tiny').closest('tr') as HTMLElement
    fireEvent.click(
      within(tinyRow).getByRole('button', { name: 'How to install' }),
    )

    const dialog = await screen.findByRole('dialog')
    expect(
      within(dialog).getByRole('tab', { name: 'Windows' }),
    ).toHaveAttribute('aria-selected', 'true')
  })

  it('synchronizes the Appearance Light/Dark control with ThemeProvider', async () => {
    vi.spyOn(httpClient, 'get').mockResolvedValue(createCapabilitiesFixture())

    renderSettingsPage()

    const lightRadio = screen.getByRole('radio', { name: /Light/i })
    const darkRadio = screen.getByRole('radio', { name: /Dark/i })

    expect(lightRadio).toHaveAttribute('aria-checked', 'true')
    expect(darkRadio).toHaveAttribute('aria-checked', 'false')

    fireEvent.click(darkRadio)

    expect(darkRadio).toHaveAttribute('aria-checked', 'true')
    expect(document.documentElement).toHaveClass('dark')
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')

    fireEvent.click(lightRadio)

    expect(lightRadio).toHaveAttribute('aria-checked', 'true')
    expect(document.documentElement).not.toHaveClass('dark')
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light')

    await screen.findByText(CACHE_DIR)
  })

  it('shows an inline error state with Retry while keeping Appearance usable', async () => {
    const getSpy = vi
      .spyOn(httpClient, 'get')
      .mockRejectedValueOnce(new Error('Network down'))
      .mockResolvedValueOnce(createCapabilitiesFixture())

    renderSettingsPage()

    expect(
      await screen.findByText(
        'Could not check Transcription Model availability',
      ),
    ).toBeInTheDocument()

    // Appearance section remains interactive even when backend fails.
    const darkRadio = screen.getByRole('radio', { name: /Dark/i })
    fireEvent.click(darkRadio)
    expect(darkRadio).toHaveAttribute('aria-checked', 'true')
    expect(document.documentElement).toHaveClass('dark')

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByText(CACHE_DIR)).toBeInTheDocument()
    expect(getSpy).toHaveBeenCalledTimes(2)
  })
})
