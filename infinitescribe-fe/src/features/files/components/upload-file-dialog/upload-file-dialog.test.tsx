import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { selectOption } from '@/test/select-option'
import { createCapabilitiesFixture } from '@/test/system-capabilities-fixture'

import * as fetchCapabilitiesModule from '../../api/fetch-system-capabilities'
import * as uploadFileModule from '../../api/upload-file'
import type { ProjectFile } from '../../types/file'
import { writeTranscriptionDefaults } from '../../utils/transcription-defaults'
import {
  UploadFileDialog,
  type UploadFileDialogProps,
} from './upload-file-dialog'

const PROJECT_ID = '0195a1b2-c3d4-7000-8000-000000000001'

const createFileFixture = (
  overrides: Partial<ProjectFile> = {},
): ProjectFile => ({
  id: '0195a1b2-c3d4-7000-8000-200000000099',
  project_id: PROJECT_ID,
  folder_id: null,
  name: 'Recording 2026-12-18 10-45.webm',
  original_filename: 'Recording 2026-12-18 10-45.webm',
  mime_type: 'audio/webm',
  size_bytes: 2048,
  duration_seconds: 3,
  language: 'en',
  model_name: 'base',
  status: 'queued',
  progress_percent: 0,
  error_message: null,
  created_at: '2026-12-18T10:45:00Z',
  updated_at: '2026-12-18T10:45:00Z',
  ...overrides,
})

class FakeMediaRecorder {
  static instances: FakeMediaRecorder[] = []
  static nextChunks: Blob[] = [
    new Blob(['recorded-audio-bytes'], { type: 'audio/webm' }),
  ]

  static isTypeSupported = vi.fn((mimeType: string) =>
    mimeType.startsWith('audio/webm'),
  )

  state: RecordingState = 'inactive'
  mimeType: string
  ondataavailable: ((event: BlobEvent) => void) | null = null
  onstop: (() => void) | null = null
  onerror: ((event: Event) => void) | null = null
  readonly stream: MediaStream

  constructor(stream: MediaStream, options?: MediaRecorderOptions) {
    this.stream = stream
    this.mimeType = options?.mimeType ?? 'audio/webm'
    FakeMediaRecorder.instances.push(this)
  }

  start = vi.fn(() => {
    this.state = 'recording'
  })

  stop = vi.fn(() => {
    if (this.state === 'inactive') {
      return
    }
    this.state = 'inactive'
    for (const chunk of FakeMediaRecorder.nextChunks) {
      this.ondataavailable?.({ data: chunk } as BlobEvent)
    }
    this.onstop?.()
  })
}

interface MediaStubHandle {
  getUserMedia: ReturnType<typeof vi.fn>
  trackStop: ReturnType<typeof vi.fn>
  createObjectURL: ReturnType<typeof vi.fn>
  revokeObjectURL: ReturnType<typeof vi.fn>
}

const installBrowserMediaStubs = (): MediaStubHandle => {
  FakeMediaRecorder.instances = []
  FakeMediaRecorder.nextChunks = [
    new Blob(['recorded-audio-bytes'], { type: 'audio/webm' }),
  ]

  const trackStop = vi.fn()
  const fakeStream = {
    getTracks: () => [{ stop: trackStop } as unknown as MediaStreamTrack],
  } as unknown as MediaStream

  const getUserMedia = vi.fn().mockResolvedValue(fakeStream)

  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: { getUserMedia },
  })
  vi.stubGlobal('MediaRecorder', FakeMediaRecorder)

  let urlCounter = 0
  const createObjectURL = vi.fn(() => {
    urlCounter += 1
    return `blob:recording-${String(urlCounter)}`
  })
  const revokeObjectURL = vi.fn()

  vi.stubGlobal('URL', {
    ...URL,
    createObjectURL,
    revokeObjectURL,
  })

  return {
    getUserMedia,
    trackStop,
    createObjectURL,
    revokeObjectURL,
  }
}

const renderDialog = (overrides: Partial<UploadFileDialogProps> = {}) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  })
  const onOpenChange = vi.fn()

  const result = render(
    <MemoryRouter>
      <QueryClientProvider client={queryClient}>
        <UploadFileDialog
          open
          onOpenChange={onOpenChange}
          projectId={PROJECT_ID}
          activeFolderId={null}
          activeFolderName={null}
          {...overrides}
        />
      </QueryClientProvider>
    </MemoryRouter>,
  )

  return { ...result, onOpenChange }
}

describe('UploadFileDialog voice recording', () => {
  const originalMediaDevices = navigator.mediaDevices

  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(
      fetchCapabilitiesModule,
      'fetchSystemCapabilities',
    ).mockResolvedValue(createCapabilitiesFixture())
    vi.spyOn(uploadFileModule, 'uploadFile').mockResolvedValue(
      createFileFixture(),
    )
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: originalMediaDevices,
    })
  })

  it('starts recording via MediaRecorder, displays an active state and elapsed timer, and stops into a timestamped File', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.setSystemTime(new Date(2026, 11, 18, 10, 45, 0))
    const media = installBrowserMediaStubs()

    renderDialog()

    const dialog = await screen.findByRole('dialog', { name: /upload file/i })
    const recordButton = within(dialog).getByRole('button', {
      name: /record voice/i,
    })

    fireEvent.click(recordButton)

    const stopButton = await within(dialog).findByRole('button', {
      name: /stop recording/i,
    })
    expect(media.getUserMedia).toHaveBeenCalledWith({ audio: true })
    const recordingStatus = within(dialog).getByRole('status')
    expect(recordingStatus).toHaveTextContent(/recording/i)
    expect(recordingStatus).toHaveTextContent('00:00')
    expect(
      within(dialog).getByRole('button', { name: /^transcribe$/i }),
    ).toBeDisabled()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000)
    })
    expect(recordingStatus).toHaveTextContent('00:03')

    fireEvent.click(stopButton)

    expect(
      await within(dialog).findByText('Recording 2026-12-18 10-45.webm'),
    ).toBeInTheDocument()
    expect(media.trackStop).toHaveBeenCalledTimes(1)
  })

  it('previews recorded audio, supports re-recording, and restores the drop zone on discard', async () => {
    const media = installBrowserMediaStubs()

    renderDialog()

    const dialog = await screen.findByRole('dialog', { name: /upload file/i })
    fireEvent.click(
      within(dialog).getByRole('button', { name: /record voice/i }),
    )

    fireEvent.click(
      await within(dialog).findByRole('button', { name: /stop recording/i }),
    )

    const previewAudio = await within(dialog).findByLabelText(
      /recorded audio preview/i,
    )
    expect(previewAudio.tagName).toBe('AUDIO')
    expect(previewAudio).toHaveAttribute('src', 'blob:recording-1')
    expect(previewAudio).toHaveAttribute('controls')

    // Re-record revokes previous preview URL and records a new clip
    fireEvent.click(within(dialog).getByRole('button', { name: /re-record/i }))
    expect(media.revokeObjectURL).toHaveBeenCalledWith('blob:recording-1')

    fireEvent.click(
      await within(dialog).findByRole('button', { name: /stop recording/i }),
    )
    const updatedPreview = await within(dialog).findByLabelText(
      /recorded audio preview/i,
    )
    expect(updatedPreview).toHaveAttribute('src', 'blob:recording-2')

    // Discard revokes current preview URL, restores drop zone, and disables Transcribe
    fireEvent.click(within(dialog).getByRole('button', { name: /discard/i }))
    expect(media.revokeObjectURL).toHaveBeenCalledWith('blob:recording-2')
    expect(within(dialog).getByTestId('file-drop-zone')).toBeInTheDocument()
    expect(
      within(dialog).queryByLabelText(/recorded audio preview/i),
    ).not.toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: /^transcribe$/i }),
    ).toBeDisabled()
  })

  it('submits a completed recording through the existing Transcribe upload flow', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.setSystemTime(new Date(2026, 11, 18, 14, 5, 0))
    installBrowserMediaStubs()

    const uploadSpy = vi
      .spyOn(uploadFileModule, 'uploadFile')
      .mockResolvedValue(createFileFixture())
    const onFileUploaded = vi.fn()

    const { onOpenChange } = renderDialog({
      activeFolderId: 'folder-9',
      activeFolderName: 'Interviews',
      onFileUploaded,
    })

    const dialog = await screen.findByRole('dialog', { name: /upload file/i })

    // Wait for capabilities auto-selection
    const modelTrigger = within(dialog).getByRole('combobox', {
      name: /transcription model/i,
    })
    await vi.waitFor(() => {
      expect(modelTrigger).toHaveTextContent('base')
    })

    fireEvent.click(
      within(dialog).getByRole('button', { name: /record voice/i }),
    )
    fireEvent.click(
      await within(dialog).findByRole('button', { name: /stop recording/i }),
    )
    expect(
      await within(dialog).findByText('Recording 2026-12-18 14-05.webm'),
    ).toBeInTheDocument()

    const languageTrigger = within(dialog).getByRole('combobox', {
      name: /language/i,
    })
    fireEvent.click(languageTrigger)
    const searchInput = await screen.findByPlaceholderText(/search language/i)
    fireEvent.change(searchInput, { target: { value: 'id' } })
    fireEvent.click(
      await screen.findByRole('option', { name: 'Indonesian (id)' }),
    )
    await selectOption(modelTrigger, /^small$/i)

    const transcribeButton = within(dialog).getByRole('button', {
      name: /^transcribe$/i,
    })
    expect(transcribeButton).toBeEnabled()
    fireEvent.click(transcribeButton)

    await vi.waitFor(() => {
      expect(uploadSpy).toHaveBeenCalledTimes(1)
    })

    const firstCall = uploadSpy.mock.calls[0]
    expect(firstCall).toBeDefined()
    if (firstCall === undefined) {
      throw new Error('Expected uploadFile to be called')
    }
    const [calledProjectId, calledPayload] = firstCall
    expect(calledProjectId).toBe(PROJECT_ID)
    expect(calledPayload.file).toBeInstanceOf(File)
    expect(calledPayload.file.name).toBe('Recording 2026-12-18 14-05.webm')
    expect(calledPayload.file.type).toMatch(/^audio\/webm/)
    expect(calledPayload.language).toBe('id')
    expect(calledPayload.modelName).toBe('small')
    expect(calledPayload.folderId).toBe('folder-9')
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(onFileUploaded).toHaveBeenCalledTimes(1)
  })

  it('surfaces an inline error on microphone permission denial without breaking normal file upload', async () => {
    const media = installBrowserMediaStubs()
    media.getUserMedia.mockRejectedValueOnce(
      new DOMException('Permission denied', 'NotAllowedError'),
    )
    const uploadSpy = vi
      .spyOn(uploadFileModule, 'uploadFile')
      .mockResolvedValue(createFileFixture())

    renderDialog()

    const dialog = await screen.findByRole('dialog', { name: /upload file/i })
    const modelTrigger = within(dialog).getByRole('combobox', {
      name: /transcription model/i,
    })
    await vi.waitFor(() => {
      expect(modelTrigger).toHaveTextContent('base')
    })

    fireEvent.click(
      within(dialog).getByRole('button', { name: /record voice/i }),
    )

    const errorAlert = await within(dialog).findByRole('alert')
    expect(errorAlert).toHaveTextContent(/microphone access was denied/i)

    // Normal file upload still works and clears the recording error
    const dropZone = within(dialog).getByTestId('file-drop-zone')
    const uploadedFile = new File(['audio-bytes'], 'backup-note.mp3', {
      type: 'audio/mpeg',
    })
    fireEvent.drop(dropZone, { dataTransfer: { files: [uploadedFile] } })

    expect(
      await within(dialog).findByText('backup-note.mp3'),
    ).toBeInTheDocument()
    expect(within(dialog).queryByRole('alert')).not.toBeInTheDocument()

    const transcribeButton = within(dialog).getByRole('button', {
      name: /^transcribe$/i,
    })
    expect(transcribeButton).toBeEnabled()
    fireEvent.click(transcribeButton)

    await vi.waitFor(() => {
      expect(uploadSpy).toHaveBeenCalledWith(PROJECT_ID, {
        file: uploadedFile,
        language: 'en',
        modelName: 'base',
        folderId: null,
      })
    })
  })

  it('surfaces an inline error when browser media recording APIs are unsupported without breaking normal file upload', async () => {
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: undefined,
    })
    vi.stubGlobal('MediaRecorder', undefined)

    renderDialog()

    const dialog = await screen.findByRole('dialog', { name: /upload file/i })
    fireEvent.click(
      within(dialog).getByRole('button', { name: /record voice/i }),
    )

    const errorAlert = await within(dialog).findByRole('alert')
    expect(errorAlert).toHaveTextContent(/not supported in this browser/i)

    const fileInput = within(dialog).getByLabelText(/audio or video file/i)
    const fallbackFile = new File(['wav-bytes'], 'voice-memo.wav', {
      type: 'audio/wav',
    })
    fireEvent.change(fileInput, { target: { files: [fallbackFile] } })

    expect(
      await within(dialog).findByText('voice-memo.wav'),
    ).toBeInTheDocument()
    expect(within(dialog).queryByRole('alert')).not.toBeInTheDocument()
  })

  it('stops active recording and releases media tracks when the dialog closes', async () => {
    const media = installBrowserMediaStubs()

    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    })
    const onOpenChange = vi.fn()

    const { rerender } = render(
      <MemoryRouter>
        <QueryClientProvider client={queryClient}>
          <UploadFileDialog
            open
            onOpenChange={onOpenChange}
            projectId={PROJECT_ID}
            activeFolderId={null}
            activeFolderName={null}
          />
        </QueryClientProvider>
      </MemoryRouter>,
    )

    const dialog = await screen.findByRole('dialog', { name: /upload file/i })
    fireEvent.click(
      within(dialog).getByRole('button', { name: /record voice/i }),
    )
    await within(dialog).findByRole('button', { name: /stop recording/i })

    rerender(
      <MemoryRouter>
        <QueryClientProvider client={queryClient}>
          <UploadFileDialog
            open={false}
            onOpenChange={onOpenChange}
            projectId={PROJECT_ID}
            activeFolderId={null}
            activeFolderName={null}
          />
        </QueryClientProvider>
      </MemoryRouter>,
    )

    expect(FakeMediaRecorder.instances[0]?.stop).toHaveBeenCalledTimes(1)
    expect(media.trackStop).toHaveBeenCalledTimes(1)
  })
})

describe('UploadFileDialog transcription defaults and prerequisite links', () => {
  beforeEach(() => {
    window.localStorage.clear()
    vi.restoreAllMocks()
    vi.spyOn(
      fetchCapabilitiesModule,
      'fetchSystemCapabilities',
    ).mockResolvedValue(createCapabilitiesFixture())
    vi.spyOn(uploadFileModule, 'uploadFile').mockResolvedValue(
      createFileFixture(),
    )
  })

  it('pre-populates language and Transcription Model from saved Transcription Defaults', async () => {
    writeTranscriptionDefaults({
      defaultModel: 'small',
      defaultLanguage: 'id',
    })

    renderDialog()

    const dialog = await screen.findByRole('dialog', { name: /upload file/i })
    const languageTrigger = within(dialog).getByRole('combobox', {
      name: /language/i,
    })
    const modelTrigger = within(dialog).getByRole('combobox', {
      name: /transcription model/i,
    })

    expect(languageTrigger).toHaveTextContent('Indonesian')
    await vi.waitFor(() => {
      expect(modelTrigger).toHaveTextContent('small')
    })
  })

  it('silently falls back to the first available Transcription Model when saved default is unavailable', async () => {
    writeTranscriptionDefaults({
      defaultModel: 'medium',
      defaultLanguage: 'id',
    })

    renderDialog()

    const dialog = await screen.findByRole('dialog', { name: /upload file/i })
    const modelTrigger = within(dialog).getByRole('combobox', {
      name: /transcription model/i,
    })

    await vi.waitFor(() => {
      expect(modelTrigger).toHaveTextContent('base')
    })
    expect(
      within(dialog).getByRole('combobox', { name: /language/i }),
    ).toHaveTextContent('Indonesian')
    expect(within(dialog).queryByRole('alert')).not.toBeInTheDocument()
  })

  it('selects no Transcription Model when no local models are installed', async () => {
    writeTranscriptionDefaults({
      defaultModel: 'small',
      defaultLanguage: 'en',
    })
    vi.spyOn(
      fetchCapabilitiesModule,
      'fetchSystemCapabilities',
    ).mockResolvedValue(
      createCapabilitiesFixture({
        models: [
          { name: 'tiny', available: false },
          { name: 'base', available: false },
          { name: 'small', available: false },
          { name: 'medium', available: false },
          { name: 'large-v3', available: false },
          { name: 'large-v3-turbo', available: false },
        ],
      }),
    )

    renderDialog()

    const dialog = await screen.findByRole('dialog', { name: /upload file/i })
    expect(
      await within(dialog).findByText(/no local transcription models/i),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('combobox', { name: /transcription model/i }),
    ).toHaveTextContent('No models available')
  })

  it('links missing-prerequisite warnings to /settings and closes the dialog on click', async () => {
    vi.spyOn(
      fetchCapabilitiesModule,
      'fetchSystemCapabilities',
    ).mockResolvedValue(
      createCapabilitiesFixture({
        models: [
          { name: 'tiny', available: false },
          { name: 'base', available: false },
          { name: 'small', available: false },
          { name: 'medium', available: false },
          { name: 'large-v3', available: false },
          { name: 'large-v3-turbo', available: false },
        ],
      }),
    )

    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    })
    const onOpenChange = vi.fn()

    render(
      <MemoryRouter initialEntries={['/projects/1']}>
        <QueryClientProvider client={queryClient}>
          <Routes>
            <Route
              path="/projects/:projectId"
              element={
                <UploadFileDialog
                  open
                  onOpenChange={onOpenChange}
                  projectId={PROJECT_ID}
                  activeFolderId={null}
                  activeFolderName={null}
                />
              }
            />
            <Route path="/settings" element={<div>Settings destination</div>} />
          </Routes>
        </QueryClientProvider>
      </MemoryRouter>,
    )

    const dialog = await screen.findByRole('dialog', { name: /upload file/i })
    const alert = await within(dialog).findByRole('alert')
    const settingsLink = within(alert).getByRole('link', { name: /settings/i })
    expect(settingsLink).toHaveAttribute('href', '/settings')
    expect(alert).not.toHaveTextContent(/setup help guide/i)

    fireEvent.click(settingsLink)

    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(await screen.findByText('Settings destination')).toBeInTheDocument()
  })

  it('supports searching languages (including jv alias) and surfaces Cantonese model compatibility errors', async () => {
    vi.spyOn(
      fetchCapabilitiesModule,
      'fetchSystemCapabilities',
    ).mockResolvedValue(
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
    )
    const uploadSpy = vi
      .spyOn(uploadFileModule, 'uploadFile')
      .mockResolvedValue(
        createFileFixture({ language: 'yue', model_name: 'large-v3' }),
      )

    renderDialog()

    const dialog = await screen.findByRole('dialog', { name: /upload file/i })
    const modelTrigger = within(dialog).getByRole('combobox', {
      name: /transcription model/i,
    })
    const languageTrigger = within(dialog).getByRole('combobox', {
      name: /language/i,
    })

    await vi.waitFor(() => {
      expect(modelTrigger).toHaveTextContent('base')
    })

    // Attach a valid media file so submit enabled/disabled reflects compatibility validation
    const fileInput = dialog.querySelector('input[type="file"]')
    expect(fileInput).not.toBeNull()
    fireEvent.change(fileInput as HTMLInputElement, {
      target: {
        files: [new File(['audio'], 'clip.mp3', { type: 'audio/mpeg' })],
      },
    })

    // On base model, Cantonese (yue) is disabled with a model requirement hint
    fireEvent.click(languageTrigger)
    const searchInput = await screen.findByPlaceholderText(/search language/i)
    fireEvent.change(searchInput, { target: { value: 'yue' } })
    const disabledCantonese = screen.getByRole('option', {
      name: /Cantonese \(yue\)/i,
    })
    expect(disabledCantonese).toHaveAttribute('aria-disabled', 'true')
    expect(disabledCantonese).toHaveTextContent(
      'Requires large-v3 or large-v3-turbo',
    )

    // Switch to large-v3, then select Cantonese (yue)
    fireEvent.keyDown(searchInput, { key: 'Escape' })
    await selectOption(modelTrigger, /^large-v3$/i)

    fireEvent.click(languageTrigger)
    const searchInput2 = await screen.findByPlaceholderText(/search language/i)
    fireEvent.change(searchInput2, { target: { value: 'cantonese' } })
    const enabledCantonese = screen.getByRole('option', {
      name: 'Cantonese (yue)',
    })
    expect(enabledCantonese).not.toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(enabledCantonese)
    expect(languageTrigger).toHaveTextContent('Cantonese (yue)')

    // Switching back to base while Cantonese (yue) is selected shows an inline error and blocks submit
    await selectOption(modelTrigger, /^base$/i)
    expect(
      await within(dialog).findByText(
        /Cantonese \(yue\) requires large-v3 or large-v3-turbo/i,
      ),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: /^transcribe$/i }),
    ).toBeDisabled()

    // Switching language via jv alias clears the error and allows submission with jw
    fireEvent.click(languageTrigger)
    const searchInput3 = await screen.findByPlaceholderText(/search language/i)
    fireEvent.change(searchInput3, { target: { value: 'jv' } })
    fireEvent.click(screen.getByRole('option', { name: 'Javanese (jw)' }))

    await vi.waitFor(() => {
      expect(
        within(dialog).queryByText(
          /Cantonese \(yue\) requires large-v3 or large-v3-turbo/i,
        ),
      ).not.toBeInTheDocument()
    })

    const transcribeButton = within(dialog).getByRole('button', {
      name: /^transcribe$/i,
    })
    expect(transcribeButton).toBeEnabled()
    fireEvent.click(transcribeButton)

    await vi.waitFor(() => {
      expect(uploadSpy).toHaveBeenCalledTimes(1)
    })
    expect(uploadSpy.mock.calls[0]?.[1].language).toBe('jw')
  })

  it('surfaces an inline Cantonese compatibility error on open when auto-resolved model is incompatible', async () => {
    writeTranscriptionDefaults({
      defaultModel: 'auto',
      defaultLanguage: 'yue',
    })

    renderDialog()

    const dialog = await screen.findByRole('dialog', { name: /upload file/i })

    await vi.waitFor(() => {
      expect(
        within(dialog).getByRole('combobox', { name: /transcription model/i }),
      ).toHaveTextContent('base')
    })

    expect(
      await within(dialog).findByText(
        /Cantonese \(yue\) requires large-v3 or large-v3-turbo/i,
      ),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: /^transcribe$/i }),
    ).toBeDisabled()
  })
})

describe('UploadFileDialog file selection layout', () => {
  beforeEach(() => {
    window.localStorage.clear()
    vi.restoreAllMocks()
    vi.spyOn(
      fetchCapabilitiesModule,
      'fetchSystemCapabilities',
    ).mockResolvedValue(createCapabilitiesFixture())
    vi.spyOn(uploadFileModule, 'uploadFile').mockResolvedValue(
      createFileFixture(),
    )
  })

  it('constrains long filenames inside the dialog grid so the file card truncates without overflowing', async () => {
    const longFilename = `${'very-long-recording-filename-'.repeat(6)}meeting.mp3`

    renderDialog()

    const dialog = await screen.findByRole('dialog', { name: /upload file/i })
    const fileInput = dialog.querySelector('input[type="file"]')
    expect(fileInput).not.toBeNull()

    fireEvent.change(fileInput as HTMLInputElement, {
      target: {
        files: [new File(['audio'], longFilename, { type: 'audio/mpeg' })],
      },
    })

    const filenameNode = await within(dialog).findByText(longFilename)
    expect(filenameNode).toHaveAttribute('title', longFilename)
    expect(filenameNode).toHaveClass('truncate')

    const form = dialog.querySelector('form')
    expect(form).not.toBeNull()
    expect(dialog).toHaveClass('grid-cols-1')
    expect(form).toHaveClass('min-w-0')
  })
})
