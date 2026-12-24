import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { TooltipProvider } from '@/components/ui/tooltip'
import {
  readTranscriptionDefaults,
  TRANSCRIPTION_MODELS,
  writeTranscriptionDefaults,
} from '@/features/files'
import { httpClient } from '@/lib/http-client'
import { THEME_STORAGE_KEY, ThemeProvider } from '@/providers'
import { mockMatchMedia } from '@/test/mock-match-media'
import { selectOption } from '@/test/select-option'
import {
  createCapabilitiesFixture,
  DEFAULT_STORAGE_DIR,
  DEFAULT_WHISPER_CACHE_DIR,
} from '@/test/system-capabilities-fixture'

import { SettingsPage } from './settings-page'

const CACHE_DIR = DEFAULT_WHISPER_CACHE_DIR

const mockGet = (
  capabilitiesImpl: () => Promise<unknown>,
  healthImpl: () => Promise<unknown> = () =>
    Promise.resolve({ status: 'ok', service: 'infinitescribe-be' }),
) => {
  return vi.spyOn(httpClient, 'get').mockImplementation((path) => {
    if (path === '/health') {
      return healthImpl()
    }
    return capabilitiesImpl()
  })
}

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
    let callCount = 0
    const getSpy = mockGet(() => {
      callCount += 1
      if (callCount === 1) {
        return Promise.resolve(createCapabilitiesFixture())
      }
      return Promise.resolve(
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
    })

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
    expect(callCount).toBe(2)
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
      within(dialog).getAllByText(/INFINITESCRIBE_WHISPER_CACHE_DIR/).length,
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
    let capCalls = 0
    mockGet(() => {
      capCalls += 1
      if (capCalls === 1) {
        return Promise.reject(new Error('Network down'))
      }
      return Promise.resolve(createCapabilitiesFixture())
    })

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

    const [retryButton] = screen.getAllByRole('button', { name: 'Retry' })
    if (!retryButton) {
      throw new Error('Expected a Retry button')
    }
    fireEvent.click(retryButton)

    expect(await screen.findByText(CACHE_DIR)).toBeInTheDocument()
    expect(capCalls).toBe(2)
  })

  it('displays ffmpeg availability and opens the OS-tabbed install instructions modal', async () => {
    setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36')
    const writeTextMock = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(window.navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    })
    mockGet(() =>
      Promise.resolve(createCapabilitiesFixture({ ffmpeg_available: false })),
    )

    renderSettingsPage()

    expect(await screen.findByText('ffmpeg / ffprobe')).toBeInTheDocument()
    const systemSection = screen.getByRole('region', {
      name: /System Requirements & Runtime/i,
    })
    expect(await within(systemSection).findByText('Missing')).toBeVisible()

    fireEvent.click(
      within(systemSection).getByRole('button', {
        name: 'Install instructions',
      }),
    )

    const dialog = await screen.findByRole('dialog')
    expect(
      within(dialog).getByRole('heading', {
        name: /Install ffmpeg and ffprobe/i,
      }),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('tab', { name: 'Windows' }),
    ).toHaveAttribute('aria-selected', 'true')
    expect(
      within(dialog).getByText('winget install Gyan.FFmpeg'),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText('ffmpeg -version && ffprobe -version'),
    ).toBeInTheDocument()

    const [copyBtn] = within(dialog).getAllByRole('button', {
      name: 'Copy command',
    })
    if (!copyBtn) {
      throw new Error('Expected a copy command button')
    }
    fireEvent.click(copyBtn)
    expect(writeTextMock).toHaveBeenCalledWith('winget install Gyan.FFmpeg')

    fireEvent.click(within(dialog).getByRole('tab', { name: 'macOS' }))
    expect(
      await within(dialog).findByText('brew install ffmpeg'),
    ).toBeInTheDocument()
  })

  it('displays CUDA Processing Unit status without warnings', async () => {
    mockGet(() =>
      Promise.resolve(
        createCapabilitiesFixture({
          compute_device: 'cuda',
          cuda_device_count: 2,
          compute_warning: null,
        }),
      ),
    )

    renderSettingsPage()

    const systemSection = screen.getByRole('region', {
      name: /System Requirements & Runtime/i,
    })
    expect(
      await within(systemSection).findByText('NVIDIA GPU (CUDA · 2 devices)'),
    ).toBeInTheDocument()
    expect(
      within(systemSection).queryByText('Processing Unit warning'),
    ).not.toBeInTheDocument()
  })

  it('surfaces compute_warning inline and opens OS-tabbed troubleshooting modal', async () => {
    setUserAgent(
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/537.36',
    )
    const warning =
      'NVIDIA GPU detected via nvidia-smi, but CTranslate2 reports 0 CUDA devices.'
    mockGet(() =>
      Promise.resolve(
        createCapabilitiesFixture({
          compute_device: 'cpu',
          cuda_device_count: 0,
          compute_warning: warning,
        }),
      ),
    )

    renderSettingsPage()

    const systemSection = screen.getByRole('region', {
      name: /System Requirements & Runtime/i,
    })
    expect(await within(systemSection).findByText('CPU')).toBeInTheDocument()
    expect(within(systemSection).getByText(warning)).toBeInTheDocument()

    fireEvent.click(
      within(systemSection).getByRole('button', {
        name: 'Troubleshoot / How to fix',
      }),
    )

    const dialog = await screen.findByRole('dialog')
    expect(
      within(dialog).getByRole('heading', {
        name: /Processing Unit troubleshooting/i,
      }),
    ).toBeInTheDocument()
    expect(within(dialog).getByRole('tab', { name: 'macOS' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(within(dialog).getByText('macOS runs on CPU')).toBeInTheDocument()

    fireEvent.click(within(dialog).getByRole('tab', { name: 'Linux' }))
    const linuxPanel = await within(dialog).findByRole('tabpanel')
    expect(within(linuxPanel).getAllByText(/CUDA 12/).length).toBeGreaterThan(0)
    expect(within(linuxPanel).getAllByText(/cuDNN 9/).length).toBeGreaterThan(0)
    expect(
      within(linuxPanel).getByText(/CUDA out-of-memory \(OOM\) recovery/i),
    ).toBeInTheDocument()
  })

  it('displays runtime storage_dir, formatted max upload size, and backend API status', async () => {
    mockGet(
      () => Promise.resolve(createCapabilitiesFixture()),
      () => Promise.resolve({ status: 'ok', service: 'infinitescribe-be' }),
    )

    renderSettingsPage()

    const systemSection = screen.getByRole('region', {
      name: /System Requirements & Runtime/i,
    })
    expect(
      await within(systemSection).findByText(DEFAULT_STORAGE_DIR),
    ).toBeInTheDocument()
    expect(within(systemSection).getByText('500.0 MB')).toBeInTheDocument()
    expect(await within(systemSection).findByText('Connected')).toBeVisible()
  })

  it('shows Disconnected badge when backend health check fails', async () => {
    mockGet(
      () => Promise.resolve(createCapabilitiesFixture()),
      () => Promise.reject(new Error('Health check failed')),
    )

    renderSettingsPage()

    const systemSection = screen.getByRole('region', {
      name: /System Requirements & Runtime/i,
    })
    expect(await within(systemSection).findByText('Disconnected')).toBeVisible()
  })

  it('persists default Transcription Model and default language in Transcription Defaults section', async () => {
    mockGet(() => Promise.resolve(createCapabilitiesFixture()))

    renderSettingsPage()

    const defaultsSection = screen.getByRole('region', {
      name: /Transcription Defaults/i,
    })
    const modelTrigger = within(defaultsSection).getByRole('combobox', {
      name: /Default Transcription Model/i,
    })
    const languageTrigger = within(defaultsSection).getByRole('combobox', {
      name: /Default language/i,
    })

    // Defaults to Auto (first available) and English.
    expect(modelTrigger).toHaveTextContent('Auto (first available)')
    expect(languageTrigger).toHaveTextContent('English')

    // Wait for capabilities so installed models populate the options.
    await screen.findByText(CACHE_DIR)

    // Only installed models (base, small) plus Auto should appear.
    fireEvent.click(modelTrigger)
    const listbox = await screen.findByRole('listbox')
    expect(
      within(listbox).getByRole('option', { name: 'Auto (first available)' }),
    ).toBeInTheDocument()
    expect(
      within(listbox).getByRole('option', { name: 'base' }),
    ).toBeInTheDocument()
    expect(
      within(listbox).getByRole('option', { name: 'small' }),
    ).toBeInTheDocument()
    expect(
      within(listbox).queryByRole('option', { name: 'medium' }),
    ).not.toBeInTheDocument()
    const smallOption = within(listbox).getByRole('option', { name: 'small' })
    fireEvent.pointerDown(smallOption)
    fireEvent.mouseUp(smallOption)
    fireEvent.click(smallOption)

    fireEvent.click(languageTrigger)
    const searchInput = await screen.findByPlaceholderText(/search language/i)
    fireEvent.change(searchInput, { target: { value: 'indonesian' } })
    fireEvent.click(screen.getByRole('option', { name: 'Indonesian (id)' }))

    expect(readTranscriptionDefaults()).toEqual({
      defaultModel: 'small',
      defaultLanguage: 'id',
    })
  })

  it('restores saved Transcription Defaults when mounted', async () => {
    writeTranscriptionDefaults({
      defaultModel: 'small',
      defaultLanguage: 'id',
    })
    mockGet(() => Promise.resolve(createCapabilitiesFixture()))

    renderSettingsPage()

    await screen.findByText(CACHE_DIR)

    const defaultsSection = screen.getByRole('region', {
      name: /Transcription Defaults/i,
    })
    expect(
      within(defaultsSection).getByRole('combobox', {
        name: /Default Transcription Model/i,
      }),
    ).toHaveTextContent('small')
    expect(
      within(defaultsSection).getByRole('combobox', {
        name: /Default language/i,
      }),
    ).toHaveTextContent('Indonesian')
  })

  it('falls back to Auto (first available) in the selector when a saved model is no longer installed', async () => {
    writeTranscriptionDefaults({
      defaultModel: 'medium',
      defaultLanguage: 'en',
    })
    mockGet(() => Promise.resolve(createCapabilitiesFixture()))

    renderSettingsPage()

    await screen.findByText(CACHE_DIR)

    const defaultsSection = screen.getByRole('region', {
      name: /Transcription Defaults/i,
    })
    expect(
      within(defaultsSection).getByRole('combobox', {
        name: /Default Transcription Model/i,
      }),
    ).toHaveTextContent('Auto (first available)')
  })

  it('persists newly supported languages and blocks saving incompatible Cantonese + model pairs', async () => {
    mockGet(() =>
      Promise.resolve(
        createCapabilitiesFixture({
          models: [
            { name: 'tiny', available: false },
            { name: 'base', available: true },
            { name: 'small', available: true },
            { name: 'medium', available: false },
            { name: 'large-v3', available: true },
            { name: 'large-v3-turbo', available: false },
          ],
        }),
      ),
    )

    renderSettingsPage()
    await screen.findByText(CACHE_DIR)

    const defaultsSection = screen.getByRole('region', {
      name: /Transcription Defaults/i,
    })
    const modelTrigger = within(defaultsSection).getByRole('combobox', {
      name: /Default Transcription Model/i,
    })
    const languageTrigger = within(defaultsSection).getByRole('combobox', {
      name: /Default language/i,
    })

    // Select large-v3 and Cantonese (yue) — valid pair persists
    await selectOption(modelTrigger, /^large-v3$/i)
    fireEvent.click(languageTrigger)
    const searchInput = await screen.findByPlaceholderText(/search language/i)
    fireEvent.change(searchInput, { target: { value: 'yue' } })
    fireEvent.click(screen.getByRole('option', { name: 'Cantonese (yue)' }))

    expect(readTranscriptionDefaults()).toEqual({
      defaultModel: 'large-v3',
      defaultLanguage: 'yue',
    })

    // Switching to small while Cantonese (yue) is active surfaces an inline error and does not save the incompatible pair
    await selectOption(modelTrigger, /^small$/i)
    expect(
      within(defaultsSection).getByText(
        /Cantonese \(yue\) requires large-v3 or large-v3-turbo/i,
      ),
    ).toBeInTheDocument()
    expect(readTranscriptionDefaults()).toEqual({
      defaultModel: 'large-v3',
      defaultLanguage: 'yue',
    })

    // Picking Japanese (ja) clears the error and persists small + ja
    fireEvent.click(languageTrigger)
    const searchInput2 = await screen.findByPlaceholderText(/search language/i)
    fireEvent.change(searchInput2, { target: { value: 'ja' } })
    fireEvent.click(screen.getByRole('option', { name: 'Japanese (ja)' }))

    expect(
      within(defaultsSection).queryByText(
        /Cantonese \(yue\) requires large-v3 or large-v3-turbo/i,
      ),
    ).not.toBeInTheDocument()
    expect(readTranscriptionDefaults()).toEqual({
      defaultModel: 'small',
      defaultLanguage: 'ja',
    })
  })
})
