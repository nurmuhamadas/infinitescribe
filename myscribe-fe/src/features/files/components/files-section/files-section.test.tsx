import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/lib/http-client'

import * as fetchFilesModule from '../../api/fetch-files'
import * as fetchCapabilitiesModule from '../../api/fetch-system-capabilities'
import * as uploadFileModule from '../../api/upload-file'
import type { ProjectFile, SystemCapabilities } from '../../types/file'
import { FilesSection, type FilesSectionProps } from './files-section'

const PROJECT_ID = '0195a1b2-c3d4-7000-8000-000000000001'

const createCapabilitiesFixture = (
  overrides: Partial<SystemCapabilities> = {},
): SystemCapabilities => ({
  ffmpeg_available: true,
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
    <QueryClientProvider client={queryClient}>
      <FilesSection
        projectId={PROJECT_ID}
        activeFolderId={null}
        activeFolderName={null}
        {...overrides}
      />
    </QueryClientProvider>,
  )
}

describe('FilesSection', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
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

  it('shows a missing-prerequisites warning banner and disables Transcribe when ffmpeg is unavailable', async () => {
    vi.spyOn(fetchFilesModule, 'fetchFiles').mockResolvedValue([])
    vi.spyOn(
      fetchCapabilitiesModule,
      'fetchSystemCapabilities',
    ).mockResolvedValue(createCapabilitiesFixture({ ffmpeg_available: false }))

    renderFilesSection()

    await screen.findByText(/no files yet/i)
    fireEvent.click(screen.getByRole('button', { name: /upload file/i }))

    const dialog = await screen.findByRole('dialog', { name: /upload file/i })
    const warning = await within(dialog).findByRole('alert')
    expect(warning).toHaveTextContent(/ffmpeg/i)
    expect(warning).toHaveTextContent(/setup help/i)

    expect(
      within(dialog).getByRole('button', { name: /^transcribe$/i }),
    ).toBeDisabled()
  })

  it('shows a missing-prerequisites warning banner and disables Transcribe when no models are locally available', async () => {
    vi.spyOn(fetchFilesModule, 'fetchFiles').mockResolvedValue([])
    vi.spyOn(
      fetchCapabilitiesModule,
      'fetchSystemCapabilities',
    ).mockResolvedValue(
      createCapabilitiesFixture({
        ffmpeg_available: true,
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
    expect(warning).toHaveTextContent(/setup help/i)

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
      within(dialog).getByText(/unsupported file format/i),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: /^transcribe$/i }),
    ).toBeDisabled()

    // Oversized file via drag-and-drop
    const dropZone = within(dialog).getByTestId('file-drop-zone')
    const hugeFile = new File(['x'], 'huge-video.mp4', { type: 'video/mp4' })
    Object.defineProperty(hugeFile, 'size', { value: 600 * 1024 * 1024 })
    fireEvent.drop(dropZone, { dataTransfer: { files: [hugeFile] } })
    expect(within(dialog).getByText(/too large/i)).toBeInTheDocument()
    expect(
      within(dialog).getByRole('button', { name: /^transcribe$/i }),
    ).toBeDisabled()

    // Valid file via drag-and-drop
    const validFile = new File(['audio-bytes'], 'demo-talk.mp3', {
      type: 'audio/mpeg',
    })
    fireEvent.drop(dropZone, { dataTransfer: { files: [validFile] } })
    expect(within(dialog).getByText('demo-talk.mp3')).toBeInTheDocument()

    // Choose Indonesian and small model
    fireEvent.click(within(dialog).getByRole('combobox', { name: /language/i }))
    const indonesianOption = await screen.findByRole('option', {
      name: 'Indonesian',
    })
    fireEvent.pointerDown(indonesianOption)
    fireEvent.mouseUp(indonesianOption)
    fireEvent.click(indonesianOption)

    fireEvent.click(
      within(dialog).getByRole('combobox', { name: /transcription model/i }),
    )
    const smallOption = await screen.findByRole('option', { name: /^small$/i })
    fireEvent.pointerDown(smallOption)
    fireEvent.mouseUp(smallOption)
    fireEvent.click(smallOption)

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
})
