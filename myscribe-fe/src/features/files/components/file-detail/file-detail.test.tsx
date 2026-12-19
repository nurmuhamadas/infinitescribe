import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/lib/http-client'
import { selectOption } from '@/test/select-option'

import * as deleteFileModule from '../../api/delete-file'
import * as downloadFileModule from '../../api/download-file'
import * as exportTranscriptModule from '../../api/export-transcript'
import * as fetchFileDetailModule from '../../api/fetch-file-detail'
import * as renameFileModule from '../../api/rename-file'
import * as retryFileModule from '../../api/retry-file'
import * as updateSegmentModule from '../../api/update-segment'
import type { FileDetail as FileDetailType } from '../../types/file'
import { formatUploadedAt } from '../../utils/file-format'
import { FileDetail, type FileDetailProps } from './file-detail'

const PROJECT_ID = '0195a1b2-c3d4-7000-8000-000000000001'
const FOLDER_ID = '0195a1b2-c3d4-7000-8000-100000000001'
const FILE_ID = '0195a1b2-c3d4-7000-8000-200000000001'

class MockEventSource {
  static instances: MockEventSource[] = []
  static readonly CONNECTING = 0
  static readonly OPEN = 1
  static readonly CLOSED = 2

  readonly url: string
  readyState = MockEventSource.OPEN
  onopen: ((event: Event) => void) | null = null
  onerror: ((event: Event) => void) | null = null
  private listeners = new Map<string, Set<EventListener>>()

  constructor(url: string) {
    this.url = url
    MockEventSource.instances.push(this)
  }

  addEventListener(type: string, listener: EventListener): void {
    const existing = this.listeners.get(type) ?? new Set<EventListener>()
    existing.add(listener)
    this.listeners.set(type, existing)
  }

  removeEventListener(type: string, listener: EventListener): void {
    this.listeners.get(type)?.delete(listener)
  }

  emit(type: string, data: unknown): void {
    const event = new MessageEvent(type, { data: JSON.stringify(data) })
    for (const listener of this.listeners.get(type) ?? []) {
      listener(event)
    }
  }

  close(): void {
    this.readyState = MockEventSource.CLOSED
  }
}

const createFileDetailFixture = (
  overrides: Partial<FileDetailType> = {},
): FileDetailType => ({
  id: FILE_ID,
  project_id: PROJECT_ID,
  folder_id: FOLDER_ID,
  name: 'keynote-recording.mp4',
  original_filename: 'keynote-recording.mp4',
  mime_type: 'video/mp4',
  size_bytes: 5_242_880,
  duration_seconds: 125.4,
  language: 'en',
  model_name: 'base',
  status: 'completed',
  progress_percent: 100,
  error_message: null,
  created_at: '2026-12-18T09:15:00Z',
  updated_at: '2026-12-18T09:20:00Z',
  segments: [
    {
      id: 'seg-1',
      position: 0,
      start_seconds: 0,
      end_seconds: 4.5,
      text: 'Welcome to the quarterly review.',
      is_edited: false,
      created_at: '2026-12-18T09:20:00Z',
      updated_at: '2026-12-18T09:20:00Z',
    },
    {
      id: 'seg-2',
      position: 1,
      start_seconds: 4.5,
      end_seconds: 10.2,
      text: 'Today we will cover product milestones.',
      is_edited: true,
      created_at: '2026-12-18T09:20:00Z',
      updated_at: '2026-12-18T09:20:00Z',
    },
  ],
  ...overrides,
})

const renderFileDetail = (overrides: Partial<FileDetailProps> = {}) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  })

  const router = createMemoryRouter(
    [
      {
        path: '/projects/:projectId/files/:fileId',
        element: (
          <FileDetail
            projectId={PROJECT_ID}
            fileId={FILE_ID}
            projectName="Q4 Interviews"
            folderAncestors={[
              {
                id: FOLDER_ID,
                label: 'Day 1',
                to: `/projects/${PROJECT_ID}/folders/${FOLDER_ID}`,
              },
            ]}
            {...overrides}
          />
        ),
      },
      {
        path: '/projects/:projectId/folders/:folderId',
        element: <div>Folder destination</div>,
      },
      {
        path: '/projects/:projectId',
        element: <div>Project root destination</div>,
      },
    ],
    {
      initialEntries: [`/projects/${PROJECT_ID}/files/${FILE_ID}`],
    },
  )

  return {
    router,
    ...render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    ),
  }
}

describe('FileDetail', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    MockEventSource.instances = []
    vi.stubGlobal('EventSource', MockEventSource)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('renders breadcrumbs, metadata, and ordered segments for a completed file', async () => {
    const file = createFileDetailFixture()
    vi.spyOn(fetchFileDetailModule, 'fetchFileDetail').mockResolvedValue(file)

    renderFileDetail()

    expect(
      await screen.findByRole('heading', { name: 'keynote-recording.mp4' }),
    ).toBeInTheDocument()

    // Breadcrumbs link back to Projects, Project, and containing Folder
    const nav = screen.getByRole('navigation', { name: /breadcrumb/i })
    expect(within(nav).getByRole('link', { name: 'Projects' })).toHaveAttribute(
      'href',
      '/projects',
    )
    expect(
      within(nav).getByRole('link', { name: 'Q4 Interviews' }),
    ).toHaveAttribute('href', `/projects/${PROJECT_ID}`)
    expect(within(nav).getByRole('link', { name: 'Day 1' })).toHaveAttribute(
      'href',
      `/projects/${PROJECT_ID}/folders/${FOLDER_ID}`,
    )

    // Metadata values
    const header = screen.getByRole('banner')
    expect(within(header).getByText('Completed')).toBeInTheDocument()
    expect(
      within(header).getByText(formatUploadedAt(file.created_at)),
    ).toBeInTheDocument()
    expect(within(header).getByText('02:05')).toBeInTheDocument()
    expect(within(header).getByText('English')).toBeInTheDocument()
    expect(within(header).getByText('base')).toBeInTheDocument()
    expect(screen.getByTestId('audio-total-time')).toHaveTextContent('02:05')

    // Ordered segments
    const items = screen.getAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(items[0]).toHaveTextContent('00:00 – 00:04')
    expect(items[0]).toHaveTextContent('Welcome to the quarterly review.')
    expect(items[1]).toHaveTextContent('00:04 – 00:10')
    expect(items[1]).toHaveTextContent(
      'Today we will cover product milestones.',
    )
    expect(items[1]).toHaveTextContent('Edited')
  })

  it('updates live progress over SSE and fetches segments when transcription completes', async () => {
    const queuedFile = createFileDetailFixture({
      status: 'queued',
      progress_percent: 0,
      segments: [],
    })
    const completedFile = createFileDetailFixture({
      status: 'completed',
      progress_percent: 100,
    })

    const fetchSpy = vi
      .spyOn(fetchFileDetailModule, 'fetchFileDetail')
      .mockResolvedValueOnce(queuedFile)
      .mockResolvedValueOnce(completedFile)

    renderFileDetail()

    expect(
      await screen.findByText(/queued for transcription/i),
    ).toBeInTheDocument()
    expect(MockEventSource.instances).toHaveLength(1)

    const source = MockEventSource.instances[0]
    expect(source).toBeDefined()

    // Live transition to processing with percentage
    act(() => {
      source?.emit('file_status', {
        file_id: FILE_ID,
        project_id: PROJECT_ID,
        folder_id: FOLDER_ID,
        status: 'processing',
        progress_percent: 64,
        error_message: null,
      })
    })

    expect(await screen.findByText(/transcribing audio/i)).toBeInTheDocument()
    expect(screen.getByText('64%')).toBeInTheDocument()

    // Live transition to completed triggers refetch and displays segments
    act(() => {
      source?.emit('file_status', {
        file_id: FILE_ID,
        project_id: PROJECT_ID,
        folder_id: FOLDER_ID,
        status: 'completed',
        progress_percent: 100,
        error_message: null,
      })
    })

    expect(
      await screen.findByText('Welcome to the quarterly review.'),
    ).toBeInTheDocument()
    expect(fetchSpy).toHaveBeenCalledTimes(2)
  })

  it('displays failed state with error message and retries when Retry is clicked', async () => {
    const failedFile = createFileDetailFixture({
      status: 'failed',
      progress_percent: 30,
      error_message: 'Whisper model crashed during decoding',
      segments: [],
    })
    vi.spyOn(fetchFileDetailModule, 'fetchFileDetail').mockResolvedValue(
      failedFile,
    )
    const retrySpy = vi.spyOn(retryFileModule, 'retryFile').mockResolvedValue({
      ...failedFile,
      status: 'queued',
      progress_percent: 0,
      error_message: null,
    })

    renderFileDetail()

    expect(await screen.findByText(/transcription failed/i)).toBeInTheDocument()
    expect(
      screen.getByText('Whisper model crashed during decoding'),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /^retry$/i }))

    await vi.waitFor(() => {
      expect(retrySpy).toHaveBeenCalledWith(PROJECT_ID, FILE_ID)
    })
    expect(
      await screen.findByText(/queued for transcription/i),
    ).toBeInTheDocument()
  })

  it('supports Download, Rename, and Delete redirecting back to the parent folder', async () => {
    const file = createFileDetailFixture()
    vi.spyOn(fetchFileDetailModule, 'fetchFileDetail').mockResolvedValue(file)
    const downloadSpy = vi
      .spyOn(downloadFileModule, 'downloadFile')
      .mockImplementation(() => undefined)
    const renameSpy = vi
      .spyOn(renameFileModule, 'renameFile')
      .mockResolvedValue({
        ...file,
        name: 'keynote-edited.mp4',
      })
    const deleteSpy = vi
      .spyOn(deleteFileModule, 'deleteFile')
      .mockResolvedValue(undefined)
    const onFileDeleted = vi.fn()

    const { router } = renderFileDetail({ onFileDeleted })

    await screen.findByRole('heading', { name: 'keynote-recording.mp4' })

    // Download
    fireEvent.click(
      screen.getByRole('button', { name: 'Actions for keynote-recording.mp4' }),
    )
    fireEvent.click(
      await screen.findByRole('menuitem', { name: /download file/i }),
    )
    expect(downloadSpy).toHaveBeenCalledWith(
      PROJECT_ID,
      FILE_ID,
      'keynote-recording.mp4',
    )

    // Rename
    fireEvent.click(
      screen.getByRole('button', { name: 'Actions for keynote-recording.mp4' }),
    )
    fireEvent.click(
      await screen.findByRole('menuitem', { name: /rename file/i }),
    )
    const renameDialog = await screen.findByRole('dialog')
    const nameInput = within(renameDialog).getByLabelText(/^name$/i)
    fireEvent.change(nameInput, { target: { value: 'keynote-edited.mp4' } })
    fireEvent.click(
      within(renameDialog).getByRole('button', { name: /save changes/i }),
    )

    expect(
      await screen.findByRole('heading', { name: 'keynote-edited.mp4' }),
    ).toBeInTheDocument()
    expect(renameSpy).toHaveBeenCalledWith(
      PROJECT_ID,
      FILE_ID,
      'keynote-edited.mp4',
    )

    // Delete redirects back to parent Folder
    fireEvent.click(
      screen.getByRole('button', { name: 'Actions for keynote-edited.mp4' }),
    )
    fireEvent.click(
      await screen.findByRole('menuitem', { name: /delete file/i }),
    )
    const confirmDialog = await screen.findByRole('alertdialog')
    fireEvent.click(
      within(confirmDialog).getByRole('button', { name: /^delete$/i }),
    )

    expect(await screen.findByText('Folder destination')).toBeInTheDocument()
    expect(deleteSpy).toHaveBeenCalledWith(PROJECT_ID, FILE_ID)
    expect(onFileDeleted).toHaveBeenCalledTimes(1)
    expect(router.state.location.pathname).toBe(
      `/projects/${PROJECT_ID}/folders/${FOLDER_ID}`,
    )
  })

  it('redirects back to project root when deleting a root-level file', async () => {
    const rootFile = createFileDetailFixture({ folder_id: null })
    vi.spyOn(fetchFileDetailModule, 'fetchFileDetail').mockResolvedValue(
      rootFile,
    )
    vi.spyOn(deleteFileModule, 'deleteFile').mockResolvedValue(undefined)

    const { router } = renderFileDetail({ folderAncestors: [] })

    await screen.findByRole('heading', { name: 'keynote-recording.mp4' })

    fireEvent.click(
      screen.getByRole('button', { name: 'Actions for keynote-recording.mp4' }),
    )
    fireEvent.click(
      await screen.findByRole('menuitem', { name: /delete file/i }),
    )
    const confirmDialog = await screen.findByRole('alertdialog')
    fireEvent.click(
      within(confirmDialog).getByRole('button', { name: /^delete$/i }),
    )

    expect(
      await screen.findByText('Project root destination'),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(`/projects/${PROJECT_ID}`)
  })

  it('controls audio playback, speed, scrubbing, and syncs active segment highlighting', async () => {
    const file = createFileDetailFixture()
    vi.spyOn(fetchFileDetailModule, 'fetchFileDetail').mockResolvedValue(file)

    const playSpy = vi
      .spyOn(HTMLMediaElement.prototype, 'play')
      .mockResolvedValue(undefined)
    const pauseSpy = vi
      .spyOn(HTMLMediaElement.prototype, 'pause')
      .mockImplementation(() => undefined)

    const { container } = renderFileDetail()

    await screen.findByRole('heading', { name: 'keynote-recording.mp4' })

    const audio = container.querySelector('audio')
    expect(audio).not.toBeNull()
    expect(audio?.getAttribute('src')).toContain(
      `/projects/${PROJECT_ID}/files/${FILE_ID}/audio`,
    )

    // Initial active segment at t=0 is segment 1
    const segments = screen.getAllByRole('listitem')
    expect(segments[0]).toHaveAttribute('data-active', 'true')
    expect(segments[1]).toHaveAttribute('data-active', 'false')

    // Play & pause buttons invoke HTMLMediaElement methods
    fireEvent.click(screen.getByRole('button', { name: /^play$/i }))
    expect(playSpy).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('button', { name: /^pause$/i }))
    expect(pauseSpy).toHaveBeenCalledTimes(1)

    // Playback speed updates audio.playbackRate
    await selectOption(
      screen.getByRole('combobox', { name: /playback speed/i }),
      '1.5×',
    )
    expect(audio?.playbackRate).toBe(1.5)

    // Scrubbing updates audio.currentTime, current time display, and active segment
    const scrubber = screen.getByRole('slider', { name: /audio timeline/i })
    fireEvent.change(scrubber, { target: { value: '6.5' } })
    expect(audio?.currentTime).toBe(6.5)
    expect(screen.getByTestId('audio-current-time')).toHaveTextContent('00:06')
    expect(segments[0]).toHaveAttribute('data-active', 'false')
    expect(segments[1]).toHaveAttribute('data-active', 'true')

    // Native timeupdate event also syncs active segment highlighting
    if (audio !== null) {
      audio.currentTime = 1.2
      fireEvent(audio, new Event('timeupdate'))
    }
    expect(screen.getByTestId('audio-current-time')).toHaveTextContent('00:01')
    expect(segments[0]).toHaveAttribute('data-active', 'true')
    expect(segments[1]).toHaveAttribute('data-active', 'false')
  })

  it('renders NotFound when the file detail endpoint returns 404', async () => {
    vi.spyOn(fetchFileDetailModule, 'fetchFileDetail').mockRejectedValue(
      new ApiError(new Response(null, { status: 404 }), {
        detail: 'File not found',
      }),
    )

    renderFileDetail()

    expect(
      await screen.findByRole('heading', { name: /file not found/i }),
    ).toBeInTheDocument()
  })

  it('seeks the audio player to segment.start_seconds and starts playback when a segment play button is clicked', async () => {
    const file = createFileDetailFixture()
    vi.spyOn(fetchFileDetailModule, 'fetchFileDetail').mockResolvedValue(file)

    const playSpy = vi
      .spyOn(HTMLMediaElement.prototype, 'play')
      .mockResolvedValue(undefined)

    const { container } = renderFileDetail()

    await screen.findByRole('heading', { name: 'keynote-recording.mp4' })

    const audio = container.querySelector('audio')
    expect(audio).not.toBeNull()

    const segments = screen.getAllByRole('listitem')
    const secondSegment = segments[1]
    if (secondSegment === undefined) {
      throw new Error('Expected second segment item')
    }
    expect(segments[0]).toHaveAttribute('data-active', 'true')
    expect(secondSegment).toHaveAttribute('data-active', 'false')

    const playSegmentButton = within(secondSegment).getByRole('button', {
      name: /play segment from 00:04/i,
    })
    fireEvent.click(playSegmentButton)

    expect(audio?.currentTime).toBe(4.5)
    expect(playSpy).toHaveBeenCalledTimes(1)
    expect(screen.getByTestId('audio-current-time')).toHaveTextContent('00:04')
    expect(screen.getByRole('button', { name: /^pause$/i })).toBeInTheDocument()
    expect(segments[0]).toHaveAttribute('data-active', 'false')
    expect(secondSegment).toHaveAttribute('data-active', 'true')
  })

  it('supports inline segment editing with cancel, validation, and persisted save', async () => {
    const file = createFileDetailFixture()
    const firstFixtureSegment = file.segments[0]
    if (firstFixtureSegment === undefined) {
      throw new Error('Expected first fixture segment')
    }
    vi.spyOn(fetchFileDetailModule, 'fetchFileDetail').mockResolvedValue(file)
    const updateSegmentSpy = vi
      .spyOn(updateSegmentModule, 'updateSegment')
      .mockResolvedValue({
        ...firstFixtureSegment,
        text: 'Welcome to the Q4 quarterly review.',
        is_edited: true,
        updated_at: '2026-12-18T10:00:00Z',
      })

    renderFileDetail()

    await screen.findByRole('heading', { name: 'keynote-recording.mp4' })

    const firstSegment = screen.getAllByRole('listitem')[0]
    if (firstSegment === undefined) {
      throw new Error('Expected first segment item')
    }
    expect(within(firstSegment).queryByText('Edited')).not.toBeInTheDocument()

    // Open inline editor and cancel without saving
    fireEvent.click(
      within(firstSegment).getByRole('button', {
        name: /edit segment at 00:00/i,
      }),
    )
    const editor = within(firstSegment).getByRole('textbox', {
      name: /segment text/i,
    })
    expect(editor).toHaveValue('Welcome to the quarterly review.')
    fireEvent.change(editor, {
      target: { value: 'Draft that will be discarded' },
    })
    fireEvent.click(
      within(firstSegment).getByRole('button', { name: /^cancel$/i }),
    )

    expect(
      within(firstSegment).queryByRole('textbox', { name: /segment text/i }),
    ).not.toBeInTheDocument()
    expect(
      within(firstSegment).getByText('Welcome to the quarterly review.'),
    ).toBeInTheDocument()
    expect(updateSegmentSpy).not.toHaveBeenCalled()

    // Re-open editor, verify empty text validation, then save trimmed text
    fireEvent.click(
      within(firstSegment).getByRole('button', {
        name: /edit segment at 00:00/i,
      }),
    )
    const reopenedEditor = within(firstSegment).getByRole('textbox', {
      name: /segment text/i,
    })
    fireEvent.change(reopenedEditor, { target: { value: '   ' } })
    fireEvent.click(
      within(firstSegment).getByRole('button', { name: /^save$/i }),
    )

    expect(
      await within(firstSegment).findByText(/segment text cannot be empty/i),
    ).toBeInTheDocument()
    expect(updateSegmentSpy).not.toHaveBeenCalled()

    fireEvent.change(reopenedEditor, {
      target: { value: '  Welcome to the Q4 quarterly review.  ' },
    })
    fireEvent.click(
      within(firstSegment).getByRole('button', { name: /^save$/i }),
    )

    await vi.waitFor(() => {
      expect(updateSegmentSpy).toHaveBeenCalledWith(
        PROJECT_ID,
        FILE_ID,
        'seg-1',
        'Welcome to the Q4 quarterly review.',
      )
    })

    expect(
      await within(firstSegment).findByText(
        'Welcome to the Q4 quarterly review.',
      ),
    ).toBeInTheDocument()
    expect(within(firstSegment).getByText('Edited')).toBeInTheDocument()
    expect(
      within(firstSegment).queryByRole('textbox', { name: /segment text/i }),
    ).not.toBeInTheDocument()
  })

  it('shows clear error feedback and keeps draft open when saving a segment edit fails', async () => {
    const file = createFileDetailFixture()
    vi.spyOn(fetchFileDetailModule, 'fetchFileDetail').mockResolvedValue(file)
    vi.spyOn(updateSegmentModule, 'updateSegment').mockRejectedValue(
      new ApiError(new Response(null, { status: 500 }), {
        detail: 'Database write failed',
      }),
    )

    renderFileDetail()

    await screen.findByRole('heading', { name: 'keynote-recording.mp4' })

    const firstSegment = screen.getAllByRole('listitem')[0]
    if (firstSegment === undefined) {
      throw new Error('Expected first segment item')
    }
    fireEvent.click(
      within(firstSegment).getByRole('button', {
        name: /edit segment at 00:00/i,
      }),
    )
    const editor = within(firstSegment).getByRole('textbox', {
      name: /segment text/i,
    })
    fireEvent.change(editor, {
      target: { value: 'Unsaved edited text' },
    })
    fireEvent.click(
      within(firstSegment).getByRole('button', { name: /^save$/i }),
    )

    const alert = await within(firstSegment).findByRole('alert')
    expect(alert).toHaveTextContent(/could not save segment/i)
    expect(alert).toHaveTextContent(/something went wrong on our end/i)
    expect(
      within(firstSegment).getByRole('textbox', { name: /segment text/i }),
    ).toHaveValue('Unsaved edited text')
  })

  it('hides Export Transcript on incomplete files and exports from completed file detail page', async () => {
    const processingFile = createFileDetailFixture({
      status: 'processing',
      progress_percent: 40,
      segments: [],
    })
    const fetchSpy = vi
      .spyOn(fetchFileDetailModule, 'fetchFileDetail')
      .mockResolvedValueOnce(processingFile)

    const { unmount } = renderFileDetail()
    await screen.findByRole('heading', { name: 'keynote-recording.mp4' })

    fireEvent.click(
      screen.getByRole('button', {
        name: /actions for keynote-recording\.mp4/i,
      }),
    )
    expect(
      await screen.findByRole('menuitem', { name: /download file/i }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('menuitem', { name: /export transcript/i }),
    ).not.toBeInTheDocument()
    unmount()

    const completedFile = createFileDetailFixture({ status: 'completed' })
    fetchSpy.mockResolvedValueOnce(completedFile)
    const blob = new Blob(['srt-content'], { type: 'application/x-subrip' })
    const exportSpy = vi
      .spyOn(exportTranscriptModule, 'exportTranscript')
      .mockResolvedValue({ blob, filename: 'keynote-recording.srt' })
    const downloadSpy = vi
      .spyOn(exportTranscriptModule, 'triggerBlobDownload')
      .mockImplementation(() => undefined)

    renderFileDetail()
    await screen.findByRole('heading', { name: 'keynote-recording.mp4' })

    fireEvent.click(
      screen.getByRole('button', {
        name: /actions for keynote-recording\.mp4/i,
      }),
    )
    fireEvent.click(
      await screen.findByRole('menuitem', { name: /export transcript/i }),
    )

    const dialog = await screen.findByRole('dialog', {
      name: /export transcript/i,
    })
    fireEvent.change(within(dialog).getByLabelText(/max words per segment/i), {
      target: { value: '6' },
    })
    fireEvent.click(within(dialog).getByRole('button', { name: /^export$/i }))

    await vi.waitFor(() => {
      expect(exportSpy).toHaveBeenCalledWith(
        PROJECT_ID,
        FILE_ID,
        {
          formats: ['srt'],
          max_words: 6,
          max_duration: 10,
          max_chars: 80,
          sentence_aware: true,
        },
        'keynote-recording.mp4',
      )
    })
    expect(downloadSpy).toHaveBeenCalledWith(blob, 'keynote-recording.srt')
    await vi.waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })
})
