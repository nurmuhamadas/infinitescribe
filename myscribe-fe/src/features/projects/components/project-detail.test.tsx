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

import { ApiError } from '@/lib/http-client'

import * as createFolderModule from '../api/create-folder'
import * as fetchFoldersModule from '../api/fetch-folders'
import * as fetchProjectModule from '../api/fetch-project'
import type { Folder } from '../types/folder'
import type { Project } from '../types/project'
import { ProjectDetail } from './project-detail'

const createProjectFixture = (overrides: Partial<Project> = {}): Project => ({
  id: '0195a1b2-c3d4-7000-8000-000000000001',
  name: 'Podcast Season 1',
  description: 'Weekly interviews and transcripts.',
  folder_count: 0,
  file_count: 0,
  created_at: '2026-12-14T10:00:00Z',
  updated_at: '2026-12-15T12:30:00Z',
  ...overrides,
})

const createFolderFixture = (overrides: Partial<Folder> = {}): Folder => ({
  id: '0195a1b2-c3d4-7000-8000-100000000001',
  project_id: '0195a1b2-c3d4-7000-8000-000000000001',
  parent_id: null,
  name: 'Season 1',
  created_at: '2026-12-15T10:00:00Z',
  updated_at: '2026-12-15T10:00:00Z',
  ...overrides,
})

const renderProjectDetail = (
  projectId = '0195a1b2-c3d4-7000-8000-000000000001',
) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <ProjectDetail projectId={projectId} />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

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

  it('renders breadcrumb, metadata, timestamps, and counts', async () => {
    const project = createProjectFixture()
    vi.spyOn(fetchProjectModule, 'fetchProject').mockResolvedValue(project)

    renderProjectDetail(project.id)

    expect(
      await screen.findByRole('heading', { name: 'Podcast Season 1' }),
    ).toBeInTheDocument()

    const breadcrumb = screen.getByRole('navigation', { name: /breadcrumb/i })
    expect(breadcrumb).toHaveTextContent('Projects')
    expect(breadcrumb).toHaveTextContent('Podcast Season 1')
    expect(screen.getByRole('link', { name: 'Projects' })).toHaveAttribute(
      'href',
      '/projects',
    )

    expect(
      screen.getByText('Weekly interviews and transcripts.'),
    ).toBeInTheDocument()
    expect(screen.getByText(/0 folders/i)).toBeInTheDocument()
    expect(screen.getByText(/0 files/i)).toBeInTheDocument()

    const times = document.querySelectorAll('time')
    expect(times).toHaveLength(2)
    expect(times[0]).toHaveAttribute('datetime', '2026-12-14T10:00:00Z')
    expect(times[1]).toHaveAttribute('datetime', '2026-12-15T12:30:00Z')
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
    expect(dialog.contains(document.activeElement)).toBe(true)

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

    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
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
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 204 }))

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    render(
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
            <Route path="/projects" element={<div>Projects List Route</div>} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    )

    await screen.findByRole('heading', { name: 'Podcast Season 1' })

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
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

  it('creates a root Folder from the header + New folder button with validation and destination context', async () => {
    const initialProject = createProjectFixture({ folder_count: 0 })
    const updatedProject = createProjectFixture({ folder_count: 1 })
    const createdFolder = createFolderFixture({
      id: 'f-created-root',
      name: 'Season 1',
      parent_id: null,
    })

    vi.spyOn(fetchProjectModule, 'fetchProject')
      .mockResolvedValueOnce(initialProject)
      .mockResolvedValue(updatedProject)
    const fetchFoldersSpy = vi
      .spyOn(fetchFoldersModule, 'fetchFolders')
      .mockResolvedValueOnce([])
      .mockResolvedValue([createdFolder])
    const createSpy = vi
      .spyOn(createFolderModule, 'createFolder')
      .mockResolvedValue(createdFolder)

    renderProjectDetail()

    await screen.findByRole('heading', { name: 'Podcast Season 1' })

    fireEvent.click(screen.getByRole('button', { name: /new folder/i }))

    const dialog = await screen.findByRole('dialog', { name: /new folder/i })
    expect(dialog).toHaveTextContent('Project root')
    expect(dialog.textContent.toLowerCase()).not.toContain('subfolder')

    // Rejects whitespace-only input inline
    const nameInput = within(dialog).getByLabelText('Name')
    fireEvent.change(nameInput, { target: { value: '   ' } })
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Create folder' }),
    )
    expect(
      await within(dialog).findByText('Folder name is required.'),
    ).toBeInTheDocument()
    expect(createSpy).not.toHaveBeenCalled()

    // Rejects >60 char input inline
    fireEvent.change(nameInput, { target: { value: 'a'.repeat(61) } })
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Create folder' }),
    )
    expect(
      await within(dialog).findByText(
        'Folder name must be 60 characters or fewer.',
      ),
    ).toBeInTheDocument()
    expect(createSpy).not.toHaveBeenCalled()

    // Submits trimmed name and selects the newly created Folder
    fireEvent.change(nameInput, { target: { value: '  Season 1  ' } })
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Create folder' }),
    )

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(createSpy).toHaveBeenCalledWith(initialProject.id, {
      name: 'Season 1',
      parent_id: null,
    })

    const aside = screen.getByRole('complementary', { name: /folders/i })
    const createdButton = await within(aside).findByRole('button', {
      name: 'Season 1',
    })
    expect(createdButton).toHaveAttribute('aria-current', 'location')
    expect(await screen.findByText(/1 folder/i)).toBeInTheDocument()
    // Initial mount + single post-create invalidation (no duplicate refetch)
    expect(fetchFoldersSpy).toHaveBeenCalledTimes(2)
  })

  it('creates inside the active Folder from header + New folder and disables it at level 3', async () => {
    const l1 = createFolderFixture({ id: 'f-1', name: 'Season 1' })
    const l2 = createFolderFixture({
      id: 'f-2',
      parent_id: l1.id,
      name: 'Episode 1',
    })
    const l3 = createFolderFixture({
      id: 'f-3',
      parent_id: l2.id,
      name: 'Raw Takes',
    })
    const createdChild = createFolderFixture({
      id: 'f-new',
      parent_id: l1.id,
      name: 'Episode 2',
    })

    vi.spyOn(fetchProjectModule, 'fetchProject').mockResolvedValue(
      createProjectFixture({ folder_count: 3 }),
    )
    vi.spyOn(fetchFoldersModule, 'fetchFolders')
      .mockResolvedValueOnce([l3, l2, l1])
      .mockResolvedValue([createdChild, l3, l2, l1])
    const createSpy = vi
      .spyOn(createFolderModule, 'createFolder')
      .mockResolvedValue(createdChild)

    renderProjectDetail()

    const aside = await screen.findByRole('complementary', {
      name: /folders/i,
    })

    // Selecting level-3 Folder disables header + New folder
    fireEvent.click(
      await within(aside).findByRole('button', { name: 'Raw Takes' }),
    )
    expect(screen.getByRole('button', { name: /new folder/i })).toBeDisabled()

    // Selecting level-1 Folder re-enables + New folder and targets it
    fireEvent.click(within(aside).getByRole('button', { name: 'Season 1' }))
    const headerNewFolderButton = screen.getByRole('button', {
      name: /new folder/i,
    })
    expect(headerNewFolderButton).toBeEnabled()

    fireEvent.click(headerNewFolderButton)
    const dialog = await screen.findByRole('dialog', { name: /new folder/i })
    expect(dialog).toHaveTextContent('Season 1')

    fireEvent.change(within(dialog).getByLabelText('Name'), {
      target: { value: 'Episode 2' },
    })
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Create folder' }),
    )

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(createSpy).toHaveBeenCalledWith(
      '0195a1b2-c3d4-7000-8000-000000000001',
      { name: 'Episode 2', parent_id: l1.id },
    )
  })

  it('creates a nested Folder from a Folder overflow menu and hides New folder at level 3', async () => {
    const l1 = createFolderFixture({ id: 'f-1', name: 'Season 1' })
    const l2 = createFolderFixture({
      id: 'f-2',
      parent_id: l1.id,
      name: 'Episode 1',
    })
    const l3 = createFolderFixture({
      id: 'f-3',
      parent_id: l2.id,
      name: 'Raw Takes',
    })
    const createdNested = createFolderFixture({
      id: 'f-nested',
      parent_id: l2.id,
      name: 'Edited Takes',
    })

    vi.spyOn(fetchProjectModule, 'fetchProject').mockResolvedValue(
      createProjectFixture({ folder_count: 3 }),
    )
    vi.spyOn(fetchFoldersModule, 'fetchFolders')
      .mockResolvedValueOnce([l3, l2, l1])
      .mockResolvedValue([createdNested, l3, l2, l1])
    const createSpy = vi
      .spyOn(createFolderModule, 'createFolder')
      .mockResolvedValue(createdNested)

    renderProjectDetail()

    const aside = await screen.findByRole('complementary', {
      name: /folders/i,
    })
    await within(aside).findByRole('button', { name: 'Raw Takes' })

    // Level-3 Folder has no New folder action
    expect(
      within(aside).queryByRole('button', { name: 'Actions for Raw Takes' }),
    ).not.toBeInTheDocument()

    // Level-2 Folder overflow menu offers New folder
    fireEvent.click(
      within(aside).getByRole('button', { name: 'Actions for Episode 1' }),
    )
    fireEvent.click(await screen.findByRole('menuitem', { name: 'New folder' }))

    const dialog = await screen.findByRole('dialog', { name: /new folder/i })
    expect(dialog).toHaveTextContent('Episode 1')

    fireEvent.change(within(dialog).getByLabelText('Name'), {
      target: { value: 'Edited Takes' },
    })
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Create folder' }),
    )

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(createSpy).toHaveBeenCalledWith(
      '0195a1b2-c3d4-7000-8000-000000000001',
      { name: 'Edited Takes', parent_id: l2.id },
    )
  })

  it('surfaces 409 Conflict errors inline in the Create Folder dialog without losing input', async () => {
    vi.spyOn(fetchProjectModule, 'fetchProject').mockResolvedValue(
      createProjectFixture(),
    )
    vi.spyOn(createFolderModule, 'createFolder').mockRejectedValue(
      new ApiError(new Response(null, { status: 409 }), {
        detail: 'A folder with this name already exists here',
      }),
    )

    renderProjectDetail()

    await screen.findByRole('heading', { name: 'Podcast Season 1' })

    fireEvent.click(screen.getByRole('button', { name: /new folder/i }))
    const dialog = await screen.findByRole('dialog', { name: /new folder/i })

    const nameInput = within(dialog).getByLabelText('Name')
    fireEvent.change(nameInput, { target: { value: 'Season 1' } })
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Create folder' }),
    )

    const alert = await within(dialog).findByRole('alert')
    expect(alert).toHaveTextContent(/already exists/i)
    expect(nameInput).toHaveValue('Season 1')
  })
})
