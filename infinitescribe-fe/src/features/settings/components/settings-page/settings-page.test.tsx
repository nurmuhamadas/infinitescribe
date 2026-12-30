import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { TooltipProvider } from '@/components/ui/tooltip'
import {
  readTranscriptionDefaults,
  TRANSCRIPTION_MODELS,
  writeTranscriptionDefaults,
} from '@/features/files'
import { ApiError, httpClient } from '@/lib/http-client'
import { LOCALE_STORAGE_KEY } from '@/lib/i18n'
import { LocaleProvider, THEME_STORAGE_KEY, ThemeProvider } from '@/providers'
import { mockMatchMedia } from '@/test/mock-match-media'
import { selectOption } from '@/test/select-option'
import {
  createCapabilitiesFixture,
  createModelCapabilityFixture,
  DEFAULT_STORAGE_DIR,
  DEFAULT_WHISPER_CACHE_DIR,
} from '@/test/system-capabilities-fixture'

import { SettingsPage } from './settings-page'

const CACHE_DIR = DEFAULT_WHISPER_CACHE_DIR

class MockEventSource {
  static instances: MockEventSource[] = []
  static readonly CONNECTING = 0
  static readonly OPEN = 1
  static readonly CLOSED = 2

  readonly url: string
  readyState = MockEventSource.CONNECTING
  onopen: ((event: Event) => void) | null = null
  onerror: ((event: Event) => void) | null = null
  private listeners = new Map<string, Set<EventListener>>()

  constructor(url: string) {
    this.url = url
    MockEventSource.instances.push(this)
  }

  addEventListener(type: string, listener: EventListener) {
    const existing = this.listeners.get(type) ?? new Set<EventListener>()
    existing.add(listener)
    this.listeners.set(type, existing)
  }

  removeEventListener(type: string, listener: EventListener) {
    this.listeners.get(type)?.delete(listener)
  }

  emit(type: string, data: unknown) {
    const event = new MessageEvent(type, { data: JSON.stringify(data) })
    for (const listener of this.listeners.get(type) ?? []) {
      listener(event)
    }
  }

  close() {
    this.readyState = MockEventSource.CLOSED
  }
}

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
      <LocaleProvider>
        <ThemeProvider>
          <TooltipProvider>
            <SettingsPage />
          </TooltipProvider>
        </ThemeProvider>
      </LocaleProvider>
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
  const originalEventSource = globalThis.EventSource

  beforeEach(() => {
    window.localStorage.clear()
    document.documentElement.classList.remove('dark')
    mockMatchMedia(false)
    setUserAgent(originalUserAgent)
    MockEventSource.instances = []
    globalThis.EventSource = MockEventSource as unknown as typeof EventSource
  })

  afterEach(() => {
    vi.restoreAllMocks()
    setUserAgent(originalUserAgent)
    globalThis.EventSource = originalEventSource
  })

  it('lists all six Transcription Models with estimated sizes, status badges, and active cache directory', async () => {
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
    expect(within(mediumRow as HTMLElement).getByText(/~1\.4 GB/)).toBeVisible()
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
            createModelCapabilityFixture('tiny', false),
            createModelCapabilityFixture('base', true),
            createModelCapabilityFixture('small', true),
            createModelCapabilityFixture('medium', true),
            createModelCapabilityFixture('large-v3', false),
            createModelCapabilityFixture('large-v3-turbo', false),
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

  it('downloads a model, streams live SSE progress, and transitions to Installed on completion', async () => {
    let capabilitiesCall = 0
    mockGet(() => {
      capabilitiesCall += 1
      if (capabilitiesCall === 1) {
        return Promise.resolve(createCapabilitiesFixture())
      }
      return Promise.resolve(
        createCapabilitiesFixture({
          models: [
            createModelCapabilityFixture('tiny', false),
            createModelCapabilityFixture('base', true),
            createModelCapabilityFixture('small', true),
            createModelCapabilityFixture('medium', true, {
              download_status: 'completed',
              progress_percent: 100,
            }),
            createModelCapabilityFixture('large-v3', false),
            createModelCapabilityFixture('large-v3-turbo', false),
          ],
        }),
      )
    })

    const postSpy = vi.spyOn(httpClient, 'post').mockResolvedValue({
      model: 'medium',
      status: 'downloading',
      downloaded_bytes: 0,
      total_bytes: 1_528_008_704,
      progress_percent: 0,
      error_message: null,
    })

    renderSettingsPage()
    await screen.findByText(CACHE_DIR)

    const mediumRow = screen.getByText('medium').closest('tr') as HTMLElement
    fireEvent.click(within(mediumRow).getByRole('button', { name: 'Download' }))

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith('/system/models/medium/download')
    })
    expect(
      await within(mediumRow).findByText('Downloading'),
    ).toBeInTheDocument()

    // While medium is downloading, other missing models' Download buttons are disabled.
    const tinyRow = screen.getByText('tiny').closest('tr') as HTMLElement
    expect(
      within(tinyRow).getByRole('button', { name: 'Download' }),
    ).toBeDisabled()

    const source = MockEventSource.instances[0]
    expect(source).toBeDefined()
    expect(source?.url).toContain('/system/models/events')

    act(() => {
      source?.emit('model_download', {
        model: 'medium',
        status: 'downloading',
        downloaded_bytes: 764_004_352,
        total_bytes: 1_528_008_704,
        progress_percent: 50,
        error_message: null,
      })
    })

    expect(await within(mediumRow).findByText(/50%/)).toBeInTheDocument()

    act(() => {
      source?.emit('model_download', {
        model: 'medium',
        status: 'completed',
        downloaded_bytes: 1_528_008_704,
        total_bytes: 1_528_008_704,
        progress_percent: 100,
        error_message: null,
      })
    })

    expect(await within(mediumRow).findByText('Installed')).toBeVisible()
  })

  it('reattaches to an active download on mount and allows cancelling it', async () => {
    mockGet(() =>
      Promise.resolve(
        createCapabilitiesFixture({
          models: [
            createModelCapabilityFixture('tiny', false),
            createModelCapabilityFixture('base', true),
            createModelCapabilityFixture('small', true),
            createModelCapabilityFixture('medium', false, {
              download_status: 'downloading',
              downloaded_bytes: 500_000_000,
              total_bytes: 1_528_008_704,
              progress_percent: 33,
            }),
            createModelCapabilityFixture('large-v3', false),
            createModelCapabilityFixture('large-v3-turbo', false),
          ],
        }),
      ),
    )

    const postSpy = vi.spyOn(httpClient, 'post').mockResolvedValue({
      model: 'medium',
      status: 'cancelled',
      downloaded_bytes: 500_000_000,
      total_bytes: 1_528_008_704,
      progress_percent: 33,
      error_message: null,
    })

    renderSettingsPage()
    await screen.findByText(CACHE_DIR)

    const mediumRow = screen.getByText('medium').closest('tr') as HTMLElement
    expect(within(mediumRow).getByText('Downloading')).toBeVisible()
    expect(within(mediumRow).getByText(/33%/)).toBeInTheDocument()

    fireEvent.click(within(mediumRow).getByRole('button', { name: 'Cancel' }))
    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith('/system/models/download/cancel')
    })
    expect(await within(mediumRow).findByText('Cancelled')).toBeVisible()
    expect(
      within(mediumRow).getByRole('button', { name: 'Retry' }),
    ).toBeVisible()
  })

  it('surfaces a conflict error alert when starting a download is rejected with 409', async () => {
    mockGet(() => Promise.resolve(createCapabilitiesFixture()))
    const conflictError = new ApiError(new Response(null, { status: 409 }), {
      detail: "Model download already in progress for 'small'",
    })
    vi.spyOn(httpClient, 'post').mockRejectedValue(conflictError)

    renderSettingsPage()
    await screen.findByText(CACHE_DIR)

    const mediumRow = screen.getByText('medium').closest('tr') as HTMLElement
    fireEvent.click(within(mediumRow).getByRole('button', { name: 'Download' }))

    expect(
      await screen.findByText("Model download already in progress for 'small'"),
    ).toBeInTheDocument()
  })

  it('deletes an installed model after confirmation and removes it from the list', async () => {
    let deleted = false
    mockGet(() =>
      Promise.resolve(
        createCapabilitiesFixture({
          models: [
            createModelCapabilityFixture('tiny', false),
            createModelCapabilityFixture('base', !deleted),
            createModelCapabilityFixture('small', true),
            createModelCapabilityFixture('medium', false),
            createModelCapabilityFixture('large-v3', false),
            createModelCapabilityFixture('large-v3-turbo', false),
          ],
        }),
      ),
    )
    const deleteSpy = vi.spyOn(httpClient, 'delete').mockImplementation(() => {
      deleted = true
      return Promise.resolve(undefined)
    })

    renderSettingsPage()
    await screen.findByText(CACHE_DIR)

    const baseRow = screen.getByText('base').closest('tr') as HTMLElement
    fireEvent.click(within(baseRow).getByRole('button', { name: 'Delete' }))

    const dialog = await screen.findByRole('alertdialog')
    expect(
      within(dialog).getByRole('heading', { name: /Delete base model\?/i }),
    ).toBeInTheDocument()

    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }))
    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith('/system/models/base')
    })
    expect(await within(baseRow).findByText('Missing')).toBeVisible()
  })

  it('shows conflict error inline in the delete dialog when the model is in use by a transcription', async () => {
    mockGet(() => Promise.resolve(createCapabilitiesFixture()))
    const conflictError = new ApiError(new Response(null, { status: 409 }), {
      detail:
        "Cannot delete model 'base' while it is in use by an active transcription",
    })
    vi.spyOn(httpClient, 'delete').mockRejectedValue(conflictError)

    renderSettingsPage()
    await screen.findByText(CACHE_DIR)

    const baseRow = screen.getByText('base').closest('tr') as HTMLElement
    fireEvent.click(within(baseRow).getByRole('button', { name: 'Delete' }))

    const dialog = await screen.findByRole('alertdialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }))

    expect(
      await within(dialog).findByText(
        "Cannot delete model 'base' while it is in use by an active transcription",
      ),
    ).toBeInTheDocument()
  })

  it('expands the Manual / Offline install section with OS-tabbed copyable CLI commands', async () => {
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

    const toggle = screen.getByRole('button', {
      name: /Manual \/ Offline install/i,
    })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')

    const panel = document.getElementById('manual-offline-install-panel')
    if (!panel) {
      throw new Error('Expected manual install panel')
    }

    // Auto-selects macOS from userAgent.
    expect(within(panel).getByRole('tab', { name: 'macOS' })).toHaveAttribute(
      'aria-selected',
      'true',
    )

    expect(
      within(panel).getByText('hf download Systran/faster-whisper-tiny'),
    ).toBeInTheDocument()

    const [firstCopyButton] = within(panel).getAllByRole('button', {
      name: 'Copy command',
    })
    if (!firstCopyButton) {
      throw new Error('Expected a copy command button')
    }
    fireEvent.click(firstCopyButton)
    expect(writeTextMock).toHaveBeenCalledWith(
      'hf download Systran/faster-whisper-tiny',
    )
    expect(
      await within(panel).findByRole('button', {
        name: 'Copied',
      }),
    ).toBeInTheDocument()

    // Switching to Windows tab displays PowerShell guidance.
    fireEvent.click(within(panel).getByRole('tab', { name: 'Windows' }))
    expect(
      await within(panel).findByText(/Run either command in PowerShell/i),
    ).toBeInTheDocument()
  })

  it('uses mobiuslabsgmbh repo and PyPI-friendly Python guidance for large-v3-turbo in Manual / Offline install', async () => {
    setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36')
    vi.spyOn(httpClient, 'get').mockResolvedValue(createCapabilitiesFixture())

    renderSettingsPage()
    await screen.findByText(CACHE_DIR)

    fireEvent.click(
      screen.getByRole('button', { name: /Manual \/ Offline install/i }),
    )

    const panel = document.getElementById('manual-offline-install-panel')
    if (!panel) {
      throw new Error('Expected manual install panel')
    }

    const modelTrigger = within(panel).getByRole('combobox', {
      name: 'Model',
    })
    await selectOption(modelTrigger, 'large-v3-turbo')

    expect(
      await within(panel).findByText(
        'hf download mobiuslabsgmbh/faster-whisper-large-v3-turbo',
      ),
    ).toBeInTheDocument()
    expect(
      within(panel).queryByText(/infinitescribe-be/i),
    ).not.toBeInTheDocument()
    expect(
      within(panel).getByText(
        /python -c "from faster_whisper import WhisperModel; WhisperModel\('large-v3-turbo'\)"/,
      ),
    ).toBeInTheDocument()
  })

  it('auto-selects the Windows tab on Windows user agents in Manual / Offline install', async () => {
    setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36')
    vi.spyOn(httpClient, 'get').mockResolvedValue(createCapabilitiesFixture())

    renderSettingsPage()
    await screen.findByText(CACHE_DIR)

    fireEvent.click(
      screen.getByRole('button', { name: /Manual \/ Offline install/i }),
    )

    const panel = document.getElementById('manual-offline-install-panel')
    if (!panel) {
      throw new Error('Expected manual install panel')
    }
    expect(within(panel).getByRole('tab', { name: 'Windows' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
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

  it('synchronizes the Display Language radio control with LocaleProvider', async () => {
    vi.spyOn(httpClient, 'get').mockResolvedValue(createCapabilitiesFixture())

    renderSettingsPage()

    const englishRadio = screen.getByRole('radio', { name: /English/i })
    const indonesianRadio = screen.getByRole('radio', {
      name: /Bahasa Indonesia/i,
    })

    expect(englishRadio).toHaveAttribute('aria-checked', 'true')
    expect(indonesianRadio).toHaveAttribute('aria-checked', 'false')

    fireEvent.click(indonesianRadio)

    expect(indonesianRadio).toHaveAttribute('aria-checked', 'true')
    expect(document.documentElement.lang).toBe('id')
    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('id')
    expect(
      screen.getByRole('heading', { name: 'Tampilan' }),
    ).toBeInTheDocument()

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

  it('does not display an ffmpeg / ffprobe requirement row or install dialog', async () => {
    mockGet(() => Promise.resolve(createCapabilitiesFixture()))

    renderSettingsPage()

    const systemSection = await screen.findByRole('region', {
      name: /System Requirements & Runtime/i,
    })
    expect(
      await within(systemSection).findByText('Processing Unit'),
    ).toBeInTheDocument()
    expect(within(systemSection).queryByText(/ffmpeg/i)).not.toBeInTheDocument()
    expect(
      within(systemSection).queryByRole('button', {
        name: /Install instructions/i,
      }),
    ).not.toBeInTheDocument()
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
      within(linuxPanel).getAllByText(/libcublas\.so\.12/).length,
    ).toBeGreaterThan(0)
    expect(
      within(linuxPanel).getAllByText(/libcudnn_ops\.so\.9/).length,
    ).toBeGreaterThan(0)
    expect(
      within(linuxPanel).queryByText(/infinitescribe-be/i),
    ).not.toBeInTheDocument()
    expect(within(linuxPanel).queryByText(/uv run/i)).not.toBeInTheDocument()
    expect(
      within(linuxPanel).getByText(/CUDA out-of-memory \(OOM\) recovery/i),
    ).toBeInTheDocument()
  })

  it('opens the PyPI-friendly Processing Unit troubleshooting dialog from the inline warning "How to fix" CTA', async () => {
    setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36')
    const warning =
      "NVIDIA GPU detected, but required CUDA 12 library 'cublas64_12.dll' could not be loaded. Transcription will run on CPU until CUDA 12 (cuBLAS 12) runtime libraries are installed."
    mockGet(() =>
      Promise.resolve(
        createCapabilitiesFixture({
          compute_device: 'cpu',
          cuda_device_count: 1,
          compute_warning: warning,
        }),
      ),
    )

    renderSettingsPage()

    const systemSection = screen.getByRole('region', {
      name: /System Requirements & Runtime/i,
    })
    expect(await within(systemSection).findByText(warning)).toBeInTheDocument()

    const alert = within(systemSection).getByRole('alert')
    fireEvent.click(within(alert).getByRole('button', { name: 'How to fix' }))

    const dialog = await screen.findByRole('dialog')
    expect(
      within(dialog).getByRole('tab', { name: 'Windows' }),
    ).toHaveAttribute('aria-selected', 'true')

    const windowsPanel = within(dialog).getByRole('tabpanel')
    expect(
      within(windowsPanel).getAllByText(/cublas64_12\.dll/).length,
    ).toBeGreaterThan(0)
    expect(
      within(windowsPanel).getAllByText(/cudnn_ops64_9\.dll/).length,
    ).toBeGreaterThan(0)
    expect(
      within(windowsPanel).queryByText(/infinitescribe-be/i),
    ).not.toBeInTheDocument()
    expect(within(windowsPanel).queryByText(/uv run/i)).not.toBeInTheDocument()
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
      name: /Default Transcription Language/i,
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
        name: /Default Transcription Language/i,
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
            createModelCapabilityFixture('tiny', false),
            createModelCapabilityFixture('base', true),
            createModelCapabilityFixture('small', true),
            createModelCapabilityFixture('medium', false),
            createModelCapabilityFixture('large-v3', true),
            createModelCapabilityFixture('large-v3-turbo', false),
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
      name: /Default Transcription Language/i,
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

  it('localizes Settings sections, model download error_code, and compute_warning_code when switching to Bahasa Indonesia', async () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, 'id')
    mockGet(() =>
      Promise.resolve(
        createCapabilitiesFixture({
          compute_device: 'cpu',
          cuda_device_count: 1,
          compute_warning:
            "NVIDIA GPU detected, but required CUDA 12 library 'libcublas.so.12' could not be loaded.",
          compute_warning_code: 'CUDA_MISSING_LIBRARY',
          compute_warning_params: { library: 'libcublas.so.12' },
          models: [
            createModelCapabilityFixture('tiny', false, {
              download_status: 'failed',
              error_message: 'English fallback error',
              error_code: 'MODEL_DOWNLOAD_NETWORK',
            }),
            createModelCapabilityFixture('base', true),
            createModelCapabilityFixture('small', true),
            createModelCapabilityFixture('medium', false),
            createModelCapabilityFixture('large-v3', false),
            createModelCapabilityFixture('large-v3-turbo', false),
          ],
        }),
      ),
    )

    const conflictError = new ApiError(new Response(null, { status: 409 }), {
      detail: "Model download already in progress for 'small'",
      error_code: 'MODEL_DOWNLOAD_IN_PROGRESS',
      error_params: { model_name: 'small' },
    })
    vi.spyOn(httpClient, 'post').mockRejectedValue(conflictError)

    renderSettingsPage()

    expect(
      await screen.findByRole('heading', { name: 'Pengaturan' }),
    ).toBeInTheDocument()

    // Distinguishes Bahasa Tampilan from Bahasa Transkripsi
    expect(
      screen.getByRole('heading', { name: 'Tampilan' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('radiogroup', { name: 'Bahasa Tampilan' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('combobox', { name: 'Bahasa Transkripsi Bawaan' }),
    ).toBeInTheDocument()

    // Localized model download error_code
    expect(
      await screen.findByText(
        /Tidak bisa terhubung ke Hugging Face untuk mengunduh Model Transkripsi/i,
      ),
    ).toBeInTheDocument()

    // Localized compute_warning_code with library parameter
    expect(
      await screen.findByText(
        /GPU NVIDIA terdeteksi, tetapi pustaka CUDA 12 yang diperlukan 'libcublas\.so\.12' tidak bisa dimuat/i,
      ),
    ).toBeInTheDocument()

    // Localized 409 conflict error_code on download action
    const mediumRow = screen.getByText('medium').closest('tr') as HTMLElement
    fireEvent.click(within(mediumRow).getByRole('button', { name: 'Unduh' }))

    expect(
      await screen.findByText(
        'Unduhan Model Transkripsi sedang berlangsung untuk “small”.',
      ),
    ).toBeInTheDocument()
  })
})
