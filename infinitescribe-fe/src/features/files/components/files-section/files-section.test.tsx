import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { DndContext } from '@/lib/dnd'
import { ApiError } from '@/lib/http-client'
import { selectOption } from '@/test/select-option'
import { createCapabilitiesFixture } from '@/test/system-capabilities-fixture'

import * as deleteFileModule from '../../api/delete-file'
import * as downloadFileModule from '../../api/download-file'
import * as exportTranscriptModule from '../../api/export-transcript'
import * as fetchFilesModule from '../../api/fetch-files'
import * as fetchCapabilitiesModule from '../../api/fetch-system-capabilities'
import * as renameFileModule from '../../api/rename-file'
import * as retryFileModule from '../../api/retry-file'
import * as uploadFileModule from '../../api/upload-file'
import type { ProjectFile } from '../../types/file'
import { FilesSection, type FilesSectionProps } from './files-section'

const PROJECT_ID = '0195a1b2-c3d4-7000-8000-000000000001'

const createFileFixture = (
  overrides: Partial<ProjectFile> = {},
): ProjectFile => ({
  id: '0195a1b2-c3d4-7000-8000-200000000001',
  project_id: PROJECT_ID,
  folder_id: null,
  name: 'interview-ep1.mp3',
  original_filename: 'interview-ep1.mp3',
  mime_type: 'audio/mpeg',
  size_bytes: 1_500_000,
  duration_seconds: 125.4,
  language: 'en',
  model_name: 'base',
  status: 'queued',
  progress_percent: 0,
  error_message: null,
  created_at: '2026-12-18T09:15:00Z',
  updated_at: '2026-12-18T09:15:00Z',
  ...overrides,
})

const renderFilesSection = (overrides: Partial<FilesSectionProps> = {}) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  })

  return render(
    <MemoryRouter>
      <QueryClientProvider client={queryClient}>
        <FilesSection
          projectId={PROJECT_ID}
          activeFolderId={null}
          activeFolderName={null}
          {...overrides}
        />
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

describe('FilesSection', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('shows a loading state while fetching files', () => {
    vi.spyOn(fetchFilesModule, 'fetchFiles').mockReturnValue(
      new Promise(() => undefined),
    )

    renderFilesSection()

    expect(screen.getByRole('status')).toHaveTextContent(/loading files/i)
    expect(
      screen.getByRole('button', { name: /upload file/i }),
    ).toBeInTheDocument()
  })

  it('shows an error state with Retry and refetches when clicked', async () => {
    const fetchSpy = vi
      .spyOn(fetchFilesModule, 'fetchFiles')
      .mockRejectedValueOnce(
        new ApiError(
          new Response(null, { status: 500 }),
          'Internal Server Error',
        ),
      )
      .mockResolvedValueOnce([])

    renderFilesSection()

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(/could not load files/i)
    fireEvent.click(within(alert).getByRole('button', { name: /retry/i }))

    expect(await screen.findByText(/no files yet/i)).toBeInTheDocument()
    expect(fetchSpy).toHaveBeenCalledTimes(2)
  })

  it('shows a clean empty state at Project root and inside a Folder', async () => {
    vi.spyOn(fetchFilesModule, 'fetchFiles').mockResolvedValue([])

    const { unmount } = renderFilesSection()

    const rootRegion = await screen.findByRole('region', {
      name: /^files \(0\)$/i,
    })
    expect(rootRegion).toHaveTextContent(/no files yet/i)
    expect(rootRegion).toHaveTextContent(
      /audio and video files added to this project will appear here/i,
    )

    unmount()

    renderFilesSection({
      activeFolderId: 'folder-1',
      activeFolderName: 'Season 1',
    })

    const folderRegion = await screen.findByRole('region', {
      name: /^files \(0\)$/i,
    })
    expect(folderRegion).toHaveTextContent(/no files in season 1/i)
    expect(folderRegion).toHaveTextContent(
      /audio and video files added to this folder will appear here/i,
    )
  })

  it('renders populated Files with Name, Uploaded at, MM:SS and HH:MM:SS durations, Language, Model, and Status', async () => {
    const shortFile = createFileFixture({
      id: 'file-1',
      name: 'standup-notes.mp3',
      duration_seconds: 125.4, // 02:05
      language: 'en',
      model_name: 'base',
      status: 'queued',
      created_at: '2026-12-18T09:15:00Z',
    })
    const longFile = createFileFixture({
      id: 'file-2',
      name: 'keynote-recording.mp4',
      duration_seconds: 3723, // 01:02:03
      language: 'id',
      model_name: 'large-v3-turbo',
      status: 'completed',
      created_at: '2026-12-17T14:30:00Z',
    })

    vi.spyOn(fetchFilesModule, 'fetchFiles').mockResolvedValue([
      shortFile,
      longFile,
    ])

    renderFilesSection()

    const region = await screen.findByRole('region', {
      name: /^files \(2\)$/i,
    })
    const table = within(region).getByRole('table')

    // Column headers
    expect(
      within(table).getByRole('columnheader', { name: /name/i }),
    ).toBeInTheDocument()
    expect(
      within(table).getByRole('columnheader', { name: /uploaded at/i }),
    ).toBeInTheDocument()
    expect(
      within(table).getByRole('columnheader', { name: /duration/i }),
    ).toBeInTheDocument()
    expect(
      within(table).getByRole('columnheader', { name: /language/i }),
    ).toBeInTheDocument()
    expect(
      within(table).getByRole('columnheader', { name: /model/i }),
    ).toBeInTheDocument()
    expect(
      within(table).getByRole('columnheader', { name: /status/i }),
    ).toBeInTheDocument()

    // Rows
    const rows = within(table).getAllByRole('row')
    expect(rows).toHaveLength(3) // header + 2 data rows

    const firstRow = rows[1]
    expect(firstRow).toHaveTextContent('standup-notes.mp3')
    expect(firstRow).toHaveTextContent('02:05')
    expect(firstRow).toHaveTextContent('English')
    expect(firstRow).toHaveTextContent('base')
    expect(firstRow).toHaveTextContent('Queued')
    expect(firstRow).toHaveTextContent(/dec 18, 2026/i)

    const secondRow = rows[2]
    expect(secondRow).toHaveTextContent('keynote-recording.mp4')
    expect(secondRow).toHaveTextContent('01:02:03')
    expect(secondRow).toHaveTextContent('Indonesian')
    expect(secondRow).toHaveTextContent('large-v3-turbo')
    expect(secondRow).toHaveTextContent('Completed')
    expect(secondRow).toHaveTextContent(/dec 17, 2026/i)
  })

  it('opens Upload File modal, auto-selects the first available model, and disables unavailable models with a lock indicator', async () => {
    vi.spyOn(fetchFilesModule, 'fetchFiles').mockResolvedValue([])
    vi.spyOn(
      fetchCapabilitiesModule,
      'fetchSystemCapabilities',
    ).mockResolvedValue(createCapabilitiesFixture())

    renderFilesSection()

    await screen.findByText(/no files yet/i)
    fireEvent.click(screen.getByRole('button', { name: /upload file/i }))

    const dialog = await screen.findByRole('dialog', { name: /upload file/i })

    // Default language is English
    const languageTrigger = within(dialog).getByRole('combobox', {
      name: /language/i,
    })
    expect(languageTrigger).toHaveTextContent('English')

    // First available model ('base') is auto-selected (skipping unavailable 'tiny')
    const modelTrigger = within(dialog).getByRole('combobox', {
      name: /transcription model/i,
    })
    await vi.waitFor(() => {
      expect(modelTrigger).toHaveTextContent('base')
    })

    // Open model dropdown and verify all 6 models with locked/unlocked states
    fireEvent.click(modelTrigger)

    const tinyOption = await screen.findByRole('option', { name: /tiny/i })
    const baseOption = screen.getByRole('option', { name: /^base$/i })
    const smallOption = screen.getByRole('option', { name: /^small$/i })
    const mediumOption = screen.getByRole('option', { name: /medium/i })
    const largeV3Option = screen.getByRole('option', {
      name: /large-v3(?!-turbo)/i,
    })
    const largeV3TurboOption = screen.getByRole('option', {
      name: /large-v3-turbo/i,
    })

    expect(tinyOption).toHaveAttribute('aria-disabled', 'true')
    expect(tinyOption).toHaveTextContent(/locked|unavailable/i)
    expect(baseOption).not.toHaveAttribute('aria-disabled', 'true')
    expect(smallOption).not.toHaveAttribute('aria-disabled', 'true')
    expect(mediumOption).toHaveAttribute('aria-disabled', 'true')
    expect(largeV3Option).toHaveAttribute('aria-disabled', 'true')
    expect(largeV3TurboOption).toHaveAttribute('aria-disabled', 'true')
  })

  it('shows a missing-prerequisites warning banner and disables Transcribe when no models are locally available', async () => {
    vi.spyOn(fetchFilesModule, 'fetchFiles').mockResolvedValue([])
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

    renderFilesSection()

    await screen.findByText(/no files yet/i)
    fireEvent.click(screen.getByRole('button', { name: /upload file/i }))

    const dialog = await screen.findByRole('dialog', { name: /upload file/i })
    const warning = await within(dialog).findByRole('alert')
    expect(warning).toHaveTextContent(/transcription models/i)
    expect(
      within(warning).getByRole('link', { name: /settings/i }),
    ).toHaveAttribute('href', '/settings')

    expect(
      within(dialog).getByRole('button', { name: /^transcribe$/i }),
    ).toBeDisabled()
  })

  it('validates unsupported and oversized files in the drop zone and submits a valid File into the list', async () => {
    const uploadedFile = createFileFixture({
      id: 'file-new',
      name: 'demo-talk.mp3',
      original_filename: 'demo-talk.mp3',
      duration_seconds: 95,
      language: 'id',
      model_name: 'small',
      status: 'queued',
    })
    let storedFiles: ProjectFile[] = []
    vi.spyOn(fetchFilesModule, 'fetchFiles').mockImplementation(() =>
      Promise.resolve(storedFiles),
    )
    vi.spyOn(
      fetchCapabilitiesModule,
      'fetchSystemCapabilities',
    ).mockResolvedValue(createCapabilitiesFixture())
    const uploadSpy = vi
      .spyOn(uploadFileModule, 'uploadFile')
      .mockImplementation(() => {
        storedFiles = [uploadedFile]
        return Promise.resolve(uploadedFile)
      })
    const onFileUploaded = vi.fn()

    renderFilesSection({ onFileUploaded })

    await screen.findByText(/no files yet/i)
    fireEvent.click(screen.getByRole('button', { name: /upload file/i }))

    const dialog = await screen.findByRole('dialog', { name: /upload file/i })
    const fileInput = within(dialog).getByLabelText(/audio or video file/i)

    // Unsupported format via click-to-browse input
    const badFile = new File(['hello'], 'notes.txt', { type: 'text/plain' })
    fireEvent.change(fileInput, { target: { files: [badFile] } })
    expect(
      await within(dialog).findByText(/unsupported file format/i),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: /^transcribe$/i }),
    ).toBeDisabled()

    // Oversized file via drag-and-drop
    const dropZone = within(dialog).getByTestId('file-drop-zone')
    const hugeFile = new File(['x'], 'huge-video.mp4', { type: 'video/mp4' })
    Object.defineProperty(hugeFile, 'size', { value: 600 * 1024 * 1024 })
    fireEvent.drop(dropZone, { dataTransfer: { files: [hugeFile] } })
    expect(await within(dialog).findByText(/too large/i)).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: /^transcribe$/i }),
    ).toBeDisabled()

    // Valid file via drag-and-drop
    const validFile = new File(['audio-bytes'], 'demo-talk.mp3', {
      type: 'audio/mpeg',
    })
    fireEvent.drop(dropZone, { dataTransfer: { files: [validFile] } })
    expect(await within(dialog).findByText('demo-talk.mp3')).toBeInTheDocument()

    // Choose Indonesian and small model
    fireEvent.click(within(dialog).getByRole('combobox', { name: /language/i }))
    const languageSearch =
      await screen.findByPlaceholderText(/search language/i)
    fireEvent.change(languageSearch, { target: { value: 'id' } })
    fireEvent.click(
      await screen.findByRole('option', { name: 'Indonesian (id)' }),
    )
    await selectOption(
      within(dialog).getByRole('combobox', { name: /transcription model/i }),
      /^small$/i,
    )

    // Submit
    const transcribeButton = within(dialog).getByRole('button', {
      name: /^transcribe$/i,
    })
    expect(transcribeButton).toBeEnabled()
    fireEvent.click(transcribeButton)

    // Modal closes and new queued File appears immediately in the list
    await vi.waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    expect(uploadSpy).toHaveBeenCalledWith(PROJECT_ID, {
      file: validFile,
      language: 'id',
      modelName: 'small',
      folderId: null,
    })
    expect(onFileUploaded).toHaveBeenCalledTimes(1)

    const region = await screen.findByRole('region', {
      name: /^files \(1\)$/i,
    })
    expect(region).toHaveTextContent('demo-talk.mp3')
    expect(region).toHaveTextContent('01:35')
    expect(region).toHaveTextContent('Indonesian')
    expect(region).toHaveTextContent('small')
    expect(region).toHaveTextContent('Queued')
  })

  it('uploads into the active Folder and displays server errors without closing the modal on failure', async () => {
    const folderId = 'folder-42'
    const folderFile = createFileFixture({
      id: 'file-folder-1',
      folder_id: folderId,
      name: 'episode-2.wav',
      duration_seconds: 42,
      language: 'en',
      model_name: 'base',
      status: 'queued',
    })
    let storedFiles: ProjectFile[] = []
    vi.spyOn(fetchFilesModule, 'fetchFiles').mockImplementation(() =>
      Promise.resolve(storedFiles),
    )
    vi.spyOn(
      fetchCapabilitiesModule,
      'fetchSystemCapabilities',
    ).mockResolvedValue(createCapabilitiesFixture())
    const uploadSpy = vi
      .spyOn(uploadFileModule, 'uploadFile')
      .mockRejectedValueOnce(
        new ApiError(new Response(null, { status: 422 }), {
          detail: 'Corrupt or unreadable media file',
        }),
      )
      .mockImplementationOnce(() => {
        storedFiles = [folderFile]
        return Promise.resolve(folderFile)
      })

    renderFilesSection({
      activeFolderId: folderId,
      activeFolderName: 'Season 1',
    })

    await screen.findByText(/no files in season 1/i)
    fireEvent.click(screen.getByRole('button', { name: /upload file/i }))

    const dialog = await screen.findByRole('dialog', { name: /upload file/i })
    const fileInput = within(dialog).getByLabelText(/audio or video file/i)
    const wavFile = new File(['wav-bytes'], 'episode-2.wav', {
      type: 'audio/wav',
    })
    fireEvent.change(fileInput, { target: { files: [wavFile] } })

    const transcribeButton = within(dialog).getByRole('button', {
      name: /^transcribe$/i,
    })
    await vi.waitFor(() => {
      expect(transcribeButton).toBeEnabled()
    })

    // First attempt fails and keeps modal open with error detail
    fireEvent.click(transcribeButton)
    const errorAlert = await within(dialog).findByRole('alert')
    expect(errorAlert).toHaveTextContent('Corrupt or unreadable media file')
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    // Retry succeeds and uploads into the active folder
    fireEvent.click(transcribeButton)
    await vi.waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(uploadSpy).toHaveBeenLastCalledWith(PROJECT_ID, {
      file: wavFile,
      language: 'en',
      modelName: 'base',
      folderId,
    })
    expect(await screen.findByText('episode-2.wav')).toBeInTheDocument()
  })

  it('subscribes to SSE, patches live status updates into the cache without polling, and closes on unmount', async () => {
    const listeners = new Map<string, Set<EventListener>>()
    const createdInstances: {
      url: string
      close: ReturnType<typeof vi.fn>
      emit: (eventType: string, payload: unknown) => void
    }[] = []

    class FakeEventSource {
      readonly url: string
      readonly close = vi.fn()

      constructor(url: string | URL) {
        this.url = String(url)
        createdInstances.push({
          url: this.url,
          close: this.close,
          emit: (eventType: string, payload: unknown) => {
            const event = new MessageEvent(eventType, {
              data: JSON.stringify(payload),
            })
            for (const listener of listeners.get(eventType) ?? []) {
              listener(event)
            }
          },
        })
      }

      addEventListener(type: string, listener: EventListener): void {
        const set = listeners.get(type) ?? new Set<EventListener>()
        set.add(listener)
        listeners.set(type, set)
      }

      removeEventListener(type: string, listener: EventListener): void {
        listeners.get(type)?.delete(listener)
      }
    }

    vi.stubGlobal('EventSource', FakeEventSource)

    const queuedFile = createFileFixture({
      id: 'file-live-1',
      name: 'live-clip.mp3',
      status: 'queued',
      progress_percent: 0,
      error_message: null,
    })
    const fetchSpy = vi
      .spyOn(fetchFilesModule, 'fetchFiles')
      .mockResolvedValue([queuedFile])

    const { unmount } = renderFilesSection()

    expect(await screen.findByText('live-clip.mp3')).toBeInTheDocument()
    expect(screen.getByText('Queued')).toBeInTheDocument()
    expect(createdInstances).toHaveLength(1)
    expect(createdInstances[0]?.url).toBe(
      `/api/v1/projects/${PROJECT_ID}/files/events`,
    )

    // Transition to processing with progress
    createdInstances[0]?.emit('file_status', {
      file_id: 'file-live-1',
      project_id: PROJECT_ID,
      folder_id: null,
      status: 'processing',
      progress_percent: 42,
      error_message: null,
    })

    expect(await screen.findByText(/processing/i)).toBeInTheDocument()
    expect(screen.getByText('42%')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '42',
    )
    // Zero polling: fetchFiles was only called once on initial load
    expect(fetchSpy).toHaveBeenCalledTimes(1)

    // Progress advances live without polling
    createdInstances[0]?.emit('file_status', {
      file_id: 'file-live-1',
      project_id: PROJECT_ID,
      folder_id: null,
      status: 'processing',
      progress_percent: 78,
      error_message: null,
    })

    expect(await screen.findByText('78%')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '78',
    )
    expect(fetchSpy).toHaveBeenCalledTimes(1)

    // Transition to completed
    createdInstances[0]?.emit('file_status', {
      file_id: 'file-live-1',
      project_id: PROJECT_ID,
      folder_id: null,
      status: 'completed',
      progress_percent: 100,
      error_message: null,
    })

    expect(await screen.findByText('Completed')).toBeInTheDocument()
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
    expect(fetchSpy).toHaveBeenCalledTimes(1)

    // Clean teardown on unmount
    unmount()
    expect(createdInstances[0]?.close).toHaveBeenCalledTimes(1)
  })

  it('displays an error indicator on failed Files and lets the user Retry from the row menu', async () => {
    const failedFile = createFileFixture({
      id: 'file-failed-1',
      name: 'broken-clip.mp3',
      status: 'failed',
      progress_percent: 35,
      error_message: 'Model decode failed',
    })
    const completedFile = createFileFixture({
      id: 'file-ok-1',
      name: 'clean-clip.mp3',
      status: 'completed',
      progress_percent: 100,
      error_message: null,
    })
    const retriedFile: ProjectFile = {
      ...failedFile,
      status: 'queued',
      progress_percent: 0,
      error_message: null,
    }

    vi.spyOn(fetchFilesModule, 'fetchFiles').mockResolvedValue([
      failedFile,
      completedFile,
    ])
    const retrySpy = vi
      .spyOn(retryFileModule, 'retryFile')
      .mockRejectedValueOnce(
        new ApiError(new Response(null, { status: 500 }), {
          detail: 'Worker temporarily unavailable',
        }),
      )
      .mockResolvedValueOnce(retriedFile)

    renderFilesSection()

    expect(await screen.findByText('broken-clip.mp3')).toBeInTheDocument()
    expect(screen.getByText('Failed')).toBeInTheDocument()
    expect(screen.getByText('Model decode failed')).toBeInTheDocument()

    // Completed file row menu does not include Retry
    fireEvent.click(
      screen.getByRole('button', { name: /actions for clean-clip\.mp3/i }),
    )
    expect(
      await screen.findByRole('menuitem', { name: /download file/i }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('menuitem', { name: /retry/i }),
    ).not.toBeInTheDocument()
    fireEvent.keyDown(document, { key: 'Escape' })

    // Open row menu for failed file and click Retry (first attempt fails)
    fireEvent.click(
      screen.getByRole('button', { name: /actions for broken-clip\.mp3/i }),
    )
    fireEvent.click(await screen.findByRole('menuitem', { name: /retry/i }))

    const errorAlert = await screen.findByRole('alert')
    expect(errorAlert).toHaveTextContent('Worker temporarily unavailable')
    expect(screen.getByText('Failed')).toBeInTheDocument()

    // Retry again -> succeeds and returns row to Queued
    fireEvent.click(
      screen.getByRole('button', { name: /actions for broken-clip\.mp3/i }),
    )
    fireEvent.click(await screen.findByRole('menuitem', { name: /retry/i }))

    expect(await screen.findByText('Queued')).toBeInTheDocument()
    expect(screen.queryByText('Model decode failed')).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(retrySpy).toHaveBeenNthCalledWith(1, PROJECT_ID, 'file-failed-1')
    expect(retrySpy).toHaveBeenNthCalledWith(2, PROJECT_ID, 'file-failed-1')
  })

  it('reconnects EventSource after a closed error and resumes live updates', async () => {
    const createdInstances: ReconnectableEventSource[] = []

    class ReconnectableEventSource {
      static readonly CONNECTING = 0
      static readonly OPEN = 1
      static readonly CLOSED = 2

      readonly url: string
      readyState = ReconnectableEventSource.OPEN
      onopen: ((event: Event) => void) | null = null
      onerror: ((event: Event) => void) | null = null
      readonly close = vi.fn(() => {
        this.readyState = ReconnectableEventSource.CLOSED
      })
      private readonly listeners = new Map<string, Set<EventListener>>()

      constructor(url: string | URL) {
        this.url = String(url)
        createdInstances.push(this)
      }

      emit(eventType: string, payload: unknown): void {
        const event = new MessageEvent(eventType, {
          data: JSON.stringify(payload),
        })
        for (const listener of this.listeners.get(eventType) ?? []) {
          listener(event)
        }
      }

      triggerClosedError(): void {
        this.readyState = ReconnectableEventSource.CLOSED
        this.onerror?.(new Event('error'))
      }

      triggerOpen(): void {
        this.readyState = ReconnectableEventSource.OPEN
        this.onopen?.(new Event('open'))
      }

      addEventListener(type: string, listener: EventListener): void {
        const set = this.listeners.get(type) ?? new Set<EventListener>()
        set.add(listener)
        this.listeners.set(type, set)
      }

      removeEventListener(type: string, listener: EventListener): void {
        this.listeners.get(type)?.delete(listener)
      }
    }

    vi.stubGlobal('EventSource', ReconnectableEventSource)

    const queuedFile = createFileFixture({
      id: 'file-reconnect-1',
      name: 'reconnect-clip.mp3',
      status: 'queued',
      progress_percent: 0,
    })
    const processingOnSync: ProjectFile = {
      ...queuedFile,
      status: 'processing',
      progress_percent: 20,
    }
    const fetchSpy = vi
      .spyOn(fetchFilesModule, 'fetchFiles')
      .mockResolvedValueOnce([queuedFile])
      .mockResolvedValueOnce([processingOnSync])

    renderFilesSection()

    expect(await screen.findByText('reconnect-clip.mp3')).toBeInTheDocument()
    expect(createdInstances).toHaveLength(1)
    createdInstances[0]?.triggerOpen()

    // Simulate backend restart causing EventSource to enter CLOSED state
    vi.useFakeTimers()
    try {
      createdInstances[0]?.triggerClosedError()
      await vi.advanceTimersByTimeAsync(1_000)
    } finally {
      vi.useRealTimers()
    }

    expect(createdInstances).toHaveLength(2)
    createdInstances[1]?.triggerOpen()

    // Reconnect triggers a one-time sync fetch that catches up to 20%
    expect(await screen.findByText('20%')).toBeInTheDocument()
    expect(fetchSpy).toHaveBeenCalledTimes(2)

    // Subsequent live SSE events work on the reconnected stream without polling
    createdInstances[1]?.emit('file_status', {
      file_id: 'file-reconnect-1',
      project_id: PROJECT_ID,
      folder_id: null,
      status: 'processing',
      progress_percent: 65,
      error_message: null,
    })

    expect(await screen.findByText('65%')).toBeInTheDocument()
    expect(fetchSpy).toHaveBeenCalledTimes(2)
  })

  it('exposes Download, Rename, and Delete actions in any File status and triggers Download File', async () => {
    const files: ProjectFile[] = [
      createFileFixture({
        id: 'f-queued',
        name: 'queued.mp3',
        status: 'queued',
      }),
      createFileFixture({
        id: 'f-processing',
        name: 'processing.mp3',
        status: 'processing',
        progress_percent: 45,
      }),
      createFileFixture({
        id: 'f-completed',
        name: 'completed.mp3',
        status: 'completed',
        progress_percent: 100,
      }),
      createFileFixture({
        id: 'f-failed',
        name: 'failed.mp3',
        status: 'failed',
      }),
    ]
    vi.spyOn(fetchFilesModule, 'fetchFiles').mockResolvedValue(files)
    const downloadSpy = vi
      .spyOn(downloadFileModule, 'downloadFile')
      .mockImplementation(() => undefined)

    renderFilesSection()

    await screen.findByText('queued.mp3')

    for (const file of files) {
      fireEvent.click(
        screen.getByRole('button', { name: `Actions for ${file.name}` }),
      )
      expect(
        await screen.findByRole('menuitem', { name: /download file/i }),
      ).toBeInTheDocument()
      expect(
        screen.getByRole('menuitem', { name: /rename file/i }),
      ).toBeInTheDocument()
      expect(
        screen.getByRole('menuitem', { name: /delete file/i }),
      ).toBeInTheDocument()

      fireEvent.click(screen.getByRole('menuitem', { name: /download file/i }))
      expect(downloadSpy).toHaveBeenCalledWith(PROJECT_ID, file.id, file.name)
    }

    expect(downloadSpy).toHaveBeenCalledTimes(4)
  })

  it('validates, submits, and handles errors in the Rename File dialog', async () => {
    const initialFile = createFileFixture({
      id: 'file-rename-1',
      name: 'raw-recording.mp3',
      status: 'completed',
    })
    const renamedFile: ProjectFile = {
      ...initialFile,
      name: 'Episode 1 Final.mp3',
    }
    let storedFiles: ProjectFile[] = [initialFile]
    vi.spyOn(fetchFilesModule, 'fetchFiles').mockImplementation(() =>
      Promise.resolve(storedFiles),
    )
    const renameSpy = vi
      .spyOn(renameFileModule, 'renameFile')
      .mockRejectedValueOnce(
        new ApiError(new Response(null, { status: 422 }), {
          detail: 'File name is invalid',
        }),
      )
      .mockImplementationOnce(() => {
        storedFiles = [renamedFile]
        return Promise.resolve(renamedFile)
      })

    renderFilesSection()

    await screen.findByText('raw-recording.mp3')
    fireEvent.click(
      screen.getByRole('button', { name: 'Actions for raw-recording.mp3' }),
    )
    fireEvent.click(
      await screen.findByRole('menuitem', { name: /rename file/i }),
    )

    const dialog = await screen.findByRole('dialog', { name: /rename file/i })
    const nameInput = within(dialog).getByLabelText(/^name$/i)
    expect(nameInput).toHaveValue('raw-recording.mp3')

    // Client-side validation rejects blank input
    fireEvent.change(nameInput, { target: { value: '   ' } })
    fireEvent.click(
      within(dialog).getByRole('button', { name: /save changes/i }),
    )
    expect(
      await within(dialog).findByText(/file name is required/i),
    ).toBeInTheDocument()
    expect(renameSpy).not.toHaveBeenCalled()

    // Server error keeps dialog open with error message
    fireEvent.change(nameInput, {
      target: { value: '  Episode 1 Final.mp3  ' },
    })
    fireEvent.click(
      within(dialog).getByRole('button', { name: /save changes/i }),
    )
    expect(
      await within(dialog).findByText('File name is invalid'),
    ).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    // Retry succeeds, closes dialog, and refreshes list
    fireEvent.click(
      within(dialog).getByRole('button', { name: /save changes/i }),
    )
    await vi.waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(renameSpy).toHaveBeenLastCalledWith(
      PROJECT_ID,
      initialFile.id,
      'Episode 1 Final.mp3',
    )
    expect(await screen.findByText('Episode 1 Final.mp3')).toBeInTheDocument()
  })

  it('confirms, handles errors, and refreshes the list in the Delete File dialog', async () => {
    const processingFile = createFileFixture({
      id: 'file-delete-1',
      name: 'live-interview.wav',
      status: 'processing',
      progress_percent: 35,
    })
    let storedFiles: ProjectFile[] = [processingFile]
    vi.spyOn(fetchFilesModule, 'fetchFiles').mockImplementation(() =>
      Promise.resolve(storedFiles),
    )
    const deleteSpy = vi
      .spyOn(deleteFileModule, 'deleteFile')
      .mockRejectedValueOnce(
        new ApiError(new Response(null, { status: 500 }), 'Server Error'),
      )
      .mockImplementationOnce(() => {
        storedFiles = []
        return Promise.resolve()
      })
    const onFileDeleted = vi.fn()

    renderFilesSection({ onFileDeleted })

    await screen.findByText('live-interview.wav')
    fireEvent.click(
      screen.getByRole('button', { name: 'Actions for live-interview.wav' }),
    )
    fireEvent.click(
      await screen.findByRole('menuitem', { name: /delete file/i }),
    )

    const dialog = await screen.findByRole('alertdialog', {
      name: /delete file/i,
    })
    expect(dialog).toHaveTextContent(/live-interview\.wav/i)
    expect(dialog).toHaveTextContent(/cancel/i)

    // First attempt fails and keeps confirmation dialog open
    fireEvent.click(within(dialog).getByRole('button', { name: /^delete$/i }))
    const errorAlert = await within(dialog).findByRole('alert')
    expect(errorAlert).toHaveTextContent(/could not delete file/i)
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()

    // Second attempt succeeds, closes dialog, notifies parent, and refreshes list
    fireEvent.click(within(dialog).getByRole('button', { name: /^delete$/i }))
    await vi.waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
    expect(deleteSpy).toHaveBeenLastCalledWith(PROJECT_ID, processingFile.id)
    expect(onFileDeleted).toHaveBeenCalledTimes(1)
    expect(await screen.findByText(/no files yet/i)).toBeInTheDocument()
  })

  it('renders Move File in the row actions menu and invokes onMoveFile when clicked', async () => {
    const file = createFileFixture({ name: 'session-01.mp3' })
    const onMoveFile = vi.fn()
    vi.spyOn(fetchFilesModule, 'fetchFiles').mockResolvedValue([file])

    renderFilesSection({ onMoveFile })

    const trigger = await screen.findByRole('button', {
      name: 'Actions for session-01.mp3',
    })
    fireEvent.click(trigger)
    fireEvent.click(await screen.findByRole('menuitem', { name: /move file/i }))

    expect(onMoveFile).toHaveBeenCalledWith(file)
  })

  it('passes searchQuery to fetchFiles and renders matching files while searching', async () => {
    const matchingFile = createFileFixture({ name: 'podcast-notes.mp3' })
    const fetchSpy = vi
      .spyOn(fetchFilesModule, 'fetchFiles')
      .mockResolvedValueOnce([matchingFile])

    renderFilesSection({ searchQuery: 'notes' })

    expect(await screen.findByText('podcast-notes.mp3')).toBeInTheDocument()
    expect(fetchSpy).toHaveBeenCalledWith(PROJECT_ID, null, 'notes')
  })

  it('links each file name to the file detail route', async () => {
    const file = createFileFixture({
      id: '0195a1b2-c3d4-7000-8000-200000000099',
      name: 'interview-final.mp3',
    })
    vi.spyOn(fetchFilesModule, 'fetchFiles').mockResolvedValue([file])

    renderFilesSection()

    const link = await screen.findByRole('link', {
      name: 'interview-final.mp3',
    })
    expect(link).toHaveAttribute(
      'href',
      `/projects/${PROJECT_ID}/files/${file.id}`,
    )
  })

  it('hides Export Transcript until a File is completed, validates dialog defaults, and triggers export download', async () => {
    const files: ProjectFile[] = [
      createFileFixture({
        id: 'f-queued',
        name: 'queued.mp3',
        status: 'queued',
      }),
      createFileFixture({
        id: 'f-processing',
        name: 'processing.mp3',
        status: 'processing',
        progress_percent: 45,
      }),
      createFileFixture({
        id: 'f-failed',
        name: 'failed.mp3',
        status: 'failed',
      }),
      createFileFixture({
        id: 'f-completed',
        name: 'completed.mp3',
        status: 'completed',
        progress_percent: 100,
      }),
    ]
    vi.spyOn(fetchFilesModule, 'fetchFiles').mockResolvedValue(files)
    const blob = new Blob(['zip-bytes'], { type: 'application/zip' })
    const exportSpy = vi
      .spyOn(exportTranscriptModule, 'exportTranscript')
      .mockResolvedValue({ blob, filename: 'completed-transcript.zip' })
    const downloadSpy = vi
      .spyOn(exportTranscriptModule, 'triggerBlobDownload')
      .mockImplementation(() => undefined)

    renderFilesSection()
    await screen.findByText('queued.mp3')

    // Non-completed files hide Export Transcript
    for (const name of ['queued.mp3', 'processing.mp3', 'failed.mp3']) {
      fireEvent.click(
        screen.getByRole('button', { name: `Actions for ${name}` }),
      )
      expect(
        await screen.findByRole('menuitem', { name: /download file/i }),
      ).toBeInTheDocument()
      expect(
        screen.queryByRole('menuitem', { name: /export transcript/i }),
      ).not.toBeInTheDocument()
      fireEvent.keyDown(document, { key: 'Escape' })
    }

    // Completed file exposes Export Transcript
    fireEvent.click(
      screen.getByRole('button', { name: 'Actions for completed.mp3' }),
    )
    fireEvent.click(
      await screen.findByRole('menuitem', { name: /export transcript/i }),
    )

    const dialog = await screen.findByRole('dialog', {
      name: /export transcript/i,
    })

    const txtCheckbox = within(dialog).getByRole('checkbox', { name: /txt/i })
    const csvCheckbox = within(dialog).getByRole('checkbox', { name: /csv/i })
    const srtCheckbox = within(dialog).getByRole('checkbox', { name: /srt/i })
    const sentenceCheckbox = within(dialog).getByRole('checkbox', {
      name: /sentence-aware segmentation/i,
    })
    const maxWordsInput = within(dialog).getByLabelText(
      /max words per segment/i,
    )
    const maxDurationInput = within(dialog).getByLabelText(
      /max duration per segment/i,
    )
    const maxCharsInput = within(dialog).getByLabelText(
      /max characters per segment/i,
    )
    const submitButton = within(dialog).getByRole('button', {
      name: /^export$/i,
    })

    // Defaults
    expect(txtCheckbox).not.toBeChecked()
    expect(csvCheckbox).not.toBeChecked()
    expect(srtCheckbox).toBeChecked()
    expect(sentenceCheckbox).toBeChecked()
    expect(maxWordsInput).toHaveValue(8)
    expect(maxDurationInput).toHaveValue(10)
    expect(maxCharsInput).toHaveValue(80)
    expect(submitButton).toBeEnabled()

    // Unchecking all formats disables submit and shows validation error
    fireEvent.click(srtCheckbox)
    expect(submitButton).toBeDisabled()
    expect(
      await within(dialog).findByText(/select at least one format/i),
    ).toBeInTheDocument()

    // Select multiple formats and submit
    fireEvent.click(txtCheckbox)
    fireEvent.click(srtCheckbox)
    expect(submitButton).toBeEnabled()
    fireEvent.click(submitButton)

    await vi.waitFor(() => {
      expect(exportSpy).toHaveBeenCalledWith(
        PROJECT_ID,
        'f-completed',
        {
          formats: ['txt', 'srt'],
          max_words: 8,
          max_duration: 10,
          max_chars: 80,
          sentence_aware: true,
        },
        'completed.mp3',
      )
    })
    expect(downloadSpy).toHaveBeenCalledWith(blob, 'completed-transcript.zip')
    await vi.waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })

  it('opens the file detail when clicking anywhere on a file row, without triggering on action menu clicks', async () => {
    const file = createFileFixture({
      id: 'f-row-click',
      name: 'standup-notes.mp3',
      status: 'completed',
    })
    vi.spyOn(fetchFilesModule, 'fetchFiles').mockResolvedValue([file])

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    render(
      <MemoryRouter initialEntries={[`/projects/${PROJECT_ID}`]}>
        <QueryClientProvider client={queryClient}>
          <Routes>
            <Route
              path="/projects/:projectId"
              element={
                <FilesSection
                  projectId={PROJECT_ID}
                  activeFolderId={null}
                  activeFolderName={null}
                />
              }
            />
            <Route
              path="/projects/:projectId/files/:fileId"
              element={<div>File Detail Route</div>}
            />
          </Routes>
        </QueryClientProvider>
      </MemoryRouter>,
    )

    const statusBadge = await screen.findByText('Completed')
    const tableContainer = document.querySelector(
      '[data-slot="table-container"]',
    )
    expect(tableContainer).toHaveClass('scrollbar-subtle')

    // Opening the action menu and selecting Rename should NOT navigate via row click
    fireEvent.click(
      screen.getByRole('button', { name: 'Actions for standup-notes.mp3' }),
    )
    fireEvent.click(
      await screen.findByRole('menuitem', { name: /rename file/i }),
    )
    expect(screen.queryByText('File Detail Route')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /cancel/i }))

    // Clicking a non-interactive cell on the row navigates to the file detail
    fireEvent.click(statusBadge)
    expect(await screen.findByText('File Detail Route')).toBeInTheDocument()
  })

  it('includes Open File as the first action menu item for any status and navigates to file detail', async () => {
    const file = createFileFixture({
      id: 'f-queued-open',
      name: 'queued-interview.mp3',
      status: 'queued',
    })
    vi.spyOn(fetchFilesModule, 'fetchFiles').mockResolvedValue([file])

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    render(
      <MemoryRouter initialEntries={[`/projects/${PROJECT_ID}`]}>
        <QueryClientProvider client={queryClient}>
          <Routes>
            <Route
              path="/projects/:projectId"
              element={
                <FilesSection
                  projectId={PROJECT_ID}
                  activeFolderId={null}
                  activeFolderName={null}
                />
              }
            />
            <Route
              path="/projects/:projectId/files/:fileId"
              element={<div>File Detail Route</div>}
            />
          </Routes>
        </QueryClientProvider>
      </MemoryRouter>,
    )

    await screen.findByText('queued-interview.mp3')
    fireEvent.click(
      screen.getByRole('button', { name: 'Actions for queued-interview.mp3' }),
    )

    const menuItems = await screen.findAllByRole('menuitem')
    const firstMenuItem = menuItems[0]
    expect(firstMenuItem).toHaveTextContent(/^Open File$/)
    if (firstMenuItem === undefined) {
      throw new Error('Expected Open File menu item')
    }

    fireEvent.click(firstMenuItem)
    expect(await screen.findByText('File Detail Route')).toBeInTheDocument()
  })

  it('uses cursor-pointer on draggable file rows at rest', async () => {
    const file = createFileFixture({
      id: 'f-drag-cursor',
      name: 'draggable.mp3',
    })
    vi.spyOn(fetchFilesModule, 'fetchFiles').mockResolvedValue([file])

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    render(
      <MemoryRouter>
        <QueryClientProvider client={queryClient}>
          <DndContext>
            <FilesSection
              projectId={PROJECT_ID}
              activeFolderId={null}
              activeFolderName={null}
              isDraggable
            />
          </DndContext>
        </QueryClientProvider>
      </MemoryRouter>,
    )

    await screen.findByText('draggable.mp3')
    const row = document.querySelector('[data-tour="project-file-row"]')
    expect(row).toHaveClass('cursor-pointer')
    expect(row).not.toHaveClass('cursor-grab')
    expect(row).toHaveClass('active:cursor-grabbing')
  })
})
