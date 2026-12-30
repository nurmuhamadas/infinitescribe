import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError, httpClient } from '@/lib/http-client'
import { LocaleProvider } from '@/providers'
import { createCapabilitiesFixture } from '@/test/system-capabilities-fixture'

import * as fetchFoldersModule from '../../api/fetch-folders'
import * as fetchProjectModule from '../../api/fetch-project'
import { ProjectDetail } from './project-detail'
import {
  createFolderFixture,
  createProjectFixture,
  mockEmptyProjectFiles,
  renderProjectDetail,
} from './project-detail-test-helpers'

describe('ProjectDetail', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(fetchFoldersModule, 'fetchFolders').mockResolvedValue([])
  })

  it('shows a loading state while fetching the project', () => {
    vi.spyOn(fetchProjectModule, 'fetchProject').mockReturnValue(
      new Promise(() => undefined),
    )

    renderProjectDetail()

    expect(screen.getByRole('status')).toBeInTheDocument()
  })

  it('shows an error state with Retry and refetches when clicked', async () => {
    const fetchSpy = vi
      .spyOn(fetchProjectModule, 'fetchProject')
      .mockRejectedValueOnce(
        new ApiError(
          new Response(null, { status: 500 }),
          'Internal Server Error',
        ),
      )
      .mockResolvedValueOnce(createProjectFixture())

    renderProjectDetail()

    expect(await screen.findByRole('alert')).toBeInTheDocument()
    const retryButton = screen.getByRole('button', { name: /retry/i })
    fireEvent.click(retryButton)

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Podcast Season 1' }),
      ).toBeInTheDocument()
    })
    expect(fetchSpy).toHaveBeenCalledTimes(2)
  })

  it('renders NotFound when the backend returns 404', async () => {
    vi.spyOn(fetchProjectModule, 'fetchProject').mockRejectedValue(
      new ApiError(new Response(null, { status: 404 }), {
        detail: 'Project not found',
      }),
    )

    renderProjectDetail()

    expect(
      await screen.findByRole('heading', { name: /project not found/i }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /back to projects/i }),
    ).toHaveAttribute('href', '/projects')
  })

  it('renders back link, heading, and description without project metadata or timestamps', async () => {
    const project = createProjectFixture()
    vi.spyOn(fetchProjectModule, 'fetchProject').mockResolvedValue(project)

    renderProjectDetail(project.id)

    expect(
      await screen.findByRole('heading', { name: 'Podcast Season 1' }),
    ).toBeInTheDocument()

    expect(
      screen.getByRole('link', { name: /back to projects/i }),
    ).toHaveAttribute('href', '/projects')
    expect(
      screen.queryByRole('navigation', { name: /^breadcrumb$/i }),
    ).not.toBeInTheDocument()

    expect(
      screen.getByText('Weekly interviews and transcripts.'),
    ).toBeInTheDocument()
    expect(screen.queryByText(/0 folders/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/0 files/i)).not.toBeInTheDocument()
    expect(document.querySelectorAll('time')).toHaveLength(0)
  })

  it('renders a muted "No description" fallback when description is null', async () => {
    vi.spyOn(fetchProjectModule, 'fetchProject').mockResolvedValue(
      createProjectFixture({ description: null }),
    )

    renderProjectDetail()

    const fallback = await screen.findByText('No description')
    expect(fallback).toHaveClass('italic')
    expect(fallback).toHaveClass('text-muted-foreground')
  })

  it('renders the desktop Folders panel with empty state', async () => {
    vi.spyOn(fetchProjectModule, 'fetchProject').mockResolvedValue(
      createProjectFixture(),
    )

    renderProjectDetail()

    const panel = await screen.findByRole('complementary', {
      name: /folders/i,
    })
    expect(panel).toHaveTextContent('Folders')
    expect(panel).toHaveTextContent('No folders yet')
  })

  it('opens the Folders sheet from the toggle and closes via close button, overlay, and Escape', async () => {
    vi.spyOn(fetchProjectModule, 'fetchProject').mockResolvedValue(
      createProjectFixture(),
    )

    renderProjectDetail()

    const toggle = await screen.findByRole('button', { name: /folders/i })

    // Open and close via close button
    fireEvent.click(toggle)
    const dialog = await screen.findByRole('dialog', { name: /folders/i })
    expect(dialog).toHaveTextContent('No folders yet')
    await waitFor(() => {
      expect(dialog.contains(document.activeElement)).toBe(true)
    })

    fireEvent.click(screen.getByRole('button', { name: /close/i }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    // Reopen and close via Escape
    fireEvent.click(toggle)
    await screen.findByRole('dialog', { name: /folders/i })
    fireEvent.keyDown(document, { key: 'Escape' })
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    // Reopen and close via overlay click
    fireEvent.click(toggle)
    await screen.findByRole('dialog', { name: /folders/i })
    const overlay = document.querySelector('[data-slot="sheet-overlay"]')
    expect(overlay).not.toBeNull()
    if (overlay !== null) {
      fireEvent.click(overlay)
    }
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })

  it('edits the project from the detail page and reflects the update', async () => {
    const initial = createProjectFixture()
    const updated = createProjectFixture({
      name: 'Podcast Season 2',
      description: 'Updated description',
    })
    vi.spyOn(fetchProjectModule, 'fetchProject')
      .mockResolvedValueOnce(initial)
      .mockResolvedValue(updated)
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(updated), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )

    renderProjectDetail()

    await screen.findByRole('heading', { name: 'Podcast Season 1' })

    fireEvent.click(
      screen.getByRole('button', { name: 'Actions for Podcast Season 1' }),
    )
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Edit' }))
    expect(screen.getByLabelText('Name')).toHaveValue('Podcast Season 1')

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Podcast Season 2' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await screen.findByRole('heading', { name: 'Podcast Season 2' })
  })

  it('deletes the project from the detail page and navigates to /projects', async () => {
    vi.spyOn(fetchProjectModule, 'fetchProject').mockResolvedValue(
      createProjectFixture(),
    )
    mockEmptyProjectFiles()
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 204 }))

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    render(
      <LocaleProvider>
        <QueryClientProvider client={queryClient}>
          <MemoryRouter
            initialEntries={['/projects/0195a1b2-c3d4-7000-8000-000000000001']}
          >
            <Routes>
              <Route
                path="/projects/:projectId"
                element={
                  <ProjectDetail projectId="0195a1b2-c3d4-7000-8000-000000000001" />
                }
              />
              <Route
                path="/projects"
                element={<div>Projects List Route</div>}
              />
            </Routes>
          </MemoryRouter>
        </QueryClientProvider>
      </LocaleProvider>,
    )

    await screen.findByRole('heading', { name: 'Podcast Season 1' })

    fireEvent.click(
      screen.getByRole('button', { name: 'Actions for Podcast Season 1' }),
    )
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Delete' }))
    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))

    await screen.findByText('Projects List Route')
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/v1/projects/0195a1b2-c3d4-7000-8000-000000000001',
      expect.objectContaining({ method: 'DELETE' }),
    )
  })

  it('renders Project root and nested Folders newest-first in both desktop aside and mobile sheet', async () => {
    vi.spyOn(fetchProjectModule, 'fetchProject').mockResolvedValue(
      createProjectFixture({ folder_count: 4 }),
    )
    const rootNewest = createFolderFixture({
      id: 'f-root-new',
      name: 'Season 2',
      created_at: '2026-12-15T12:00:00Z',
    })
    const rootOlder = createFolderFixture({
      id: 'f-root-old',
      name: 'Season 1',
      created_at: '2026-12-15T10:00:00Z',
    })
    const level2 = createFolderFixture({
      id: 'f-level-2',
      parent_id: rootNewest.id,
      name: 'Interviews',
      created_at: '2026-12-15T12:05:00Z',
    })
    const level3 = createFolderFixture({
      id: 'f-level-3',
      parent_id: level2.id,
      name: 'Raw Takes',
      created_at: '2026-12-15T12:10:00Z',
    })
    // API returns flat newest-first list
    vi.spyOn(fetchFoldersModule, 'fetchFolders').mockResolvedValue([
      level3,
      level2,
      rootNewest,
      rootOlder,
    ])

    renderProjectDetail()

    const aside = await screen.findByRole('complementary', {
      name: /folders/i,
    })

    // Project root is selected by default
    const rootButton = await within(aside).findByRole('button', {
      name: /project root/i,
    })
    expect(rootButton).toHaveAttribute('aria-current', 'location')

    // Tree renders Season 2 -> Interviews -> Raw Takes before Season 1
    const treeButtons = within(aside)
      .getAllByRole('button')
      .filter((btn) =>
        [
          'Project root',
          'Season 2',
          'Interviews',
          'Raw Takes',
          'Season 1',
        ].includes(btn.textContent.trim()),
      )
    expect(treeButtons.map((btn) => btn.textContent.trim())).toEqual([
      'Project root',
      'Season 2',
      'Interviews',
      'Raw Takes',
      'Season 1',
    ])

    // Clicking a Folder marks it as active
    fireEvent.click(within(aside).getByRole('button', { name: 'Interviews' }))
    expect(
      within(aside).getByRole('button', { name: 'Interviews' }),
    ).toHaveAttribute('aria-current', 'location')
    expect(rootButton).not.toHaveAttribute('aria-current', 'location')

    // Mobile sheet displays the same hierarchy and active selection
    fireEvent.click(screen.getByRole('button', { name: /^folders$/i }))
    const sheet = await screen.findByRole('dialog', { name: /folders/i })
    expect(
      within(sheet).getByRole('button', { name: 'Interviews' }),
    ).toHaveAttribute('aria-current', 'location')
    expect(
      within(sheet).getByRole('button', { name: 'Raw Takes' }),
    ).toBeInTheDocument()
  })

  it('shows an error state in the Folders panel and retries when clicked', async () => {
    vi.spyOn(fetchProjectModule, 'fetchProject').mockResolvedValue(
      createProjectFixture(),
    )
    const foldersSpy = vi
      .spyOn(fetchFoldersModule, 'fetchFolders')
      .mockRejectedValueOnce(
        new ApiError(
          new Response(null, { status: 500 }),
          'Internal Server Error',
        ),
      )
      .mockResolvedValueOnce([
        createFolderFixture({ name: 'Recovered Folder' }),
      ])

    renderProjectDetail()

    const aside = await screen.findByRole('complementary', {
      name: /folders/i,
    })
    expect(await within(aside).findByRole('alert')).toBeInTheDocument()

    fireEvent.click(within(aside).getByRole('button', { name: /retry/i }))

    expect(
      await within(aside).findByRole('button', { name: 'Recovered Folder' }),
    ).toBeInTheDocument()
    expect(foldersSpy).toHaveBeenCalledTimes(2)
  })

  it('refetches the Project after uploading a File so Project file_count stays current', async () => {
    const projectId = '0195a1b2-c3d4-7000-8000-000000000001'
    const fetchProjectSpy = vi
      .spyOn(fetchProjectModule, 'fetchProject')
      .mockResolvedValueOnce(createProjectFixture({ file_count: 0 }))
      .mockResolvedValueOnce(createProjectFixture({ file_count: 1 }))

    const uploadedFile = {
      id: 'file-1',
      project_id: projectId,
      folder_id: null,
      name: 'intro.mp3',
      original_filename: 'intro.mp3',
      mime_type: 'audio/mpeg',
      size_bytes: 1024,
      duration_seconds: 65,
      language: 'en',
      model_name: 'base',
      status: 'queued',
      progress_percent: 0,
      error_message: null,
      created_at: '2026-12-18T10:00:00Z',
      updated_at: '2026-12-18T10:00:00Z',
    }
    let filesList: (typeof uploadedFile)[] = []

    const originalGet = httpClient.get.bind(httpClient)
    vi.spyOn(httpClient, 'get').mockImplementation((path, options) => {
      if (path === `/projects/${projectId}/files`) {
        return Promise.resolve(filesList)
      }
      if (path === '/system/capabilities') {
        return Promise.resolve(
          createCapabilitiesFixture({
            models: [{ name: 'base', available: true }],
          }),
        )
      }
      return originalGet(path, options)
    })
    vi.spyOn(httpClient, 'post').mockImplementation(() => {
      filesList = [uploadedFile]
      return Promise.resolve(uploadedFile)
    })

    renderProjectDetail(projectId)

    await screen.findByText(/no files yet/i)
    fireEvent.click(screen.getByRole('button', { name: /upload file/i }))

    const dialog = await screen.findByRole('dialog', { name: /upload file/i })
    const fileInput = within(dialog).getByLabelText(/audio or video file/i)
    fireEvent.change(fileInput, {
      target: {
        files: [new File(['audio'], 'intro.mp3', { type: 'audio/mpeg' })],
      },
    })

    const transcribeButton = within(dialog).getByRole('button', {
      name: /^transcribe$/i,
    })
    await waitFor(() => {
      expect(transcribeButton).toBeEnabled()
    })
    fireEvent.click(transcribeButton)

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(await screen.findByText('intro.mp3')).toBeInTheDocument()
    await waitFor(() => {
      expect(fetchProjectSpy).toHaveBeenCalledTimes(2)
    })
  })
})
