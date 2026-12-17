import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import {
  MemoryRouter,
  Route,
  Routes,
  useLocation,
  useParams,
} from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/lib/http-client'

import * as createFolderModule from '../../api/create-folder'
import * as deleteFolderModule from '../../api/delete-folder'
import * as fetchFoldersModule from '../../api/fetch-folders'
import * as fetchProjectModule from '../../api/fetch-project'
import * as updateFolderModule from '../../api/update-folder'
import type { Folder } from '../../types/folder'
import type { Project } from '../../types/project'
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

const createNestedFolderChain = () => {
  const season1 = createFolderFixture({
    id: 'f-season-1',
    name: 'Season 1',
    created_at: '2026-12-15T10:00:00Z',
  })
  const episode1 = createFolderFixture({
    id: 'f-episode-1',
    parent_id: season1.id,
    name: 'Episode 1',
    created_at: '2026-12-15T11:00:00Z',
  })
  const rawTakes = createFolderFixture({
    id: 'f-raw-takes',
    parent_id: episode1.id,
    name: 'Raw Takes',
    created_at: '2026-12-15T12:00:00Z',
  })
  return { season1, episode1, rawTakes }
}

function LocationDisplay() {
  const location = useLocation()
  return <div data-testid="location-pathname">{location.pathname}</div>
}

function ProjectDetailRoute() {
  const { projectId = '', folderId } = useParams<{
    projectId: string
    folderId?: string
  }>()
  return <ProjectDetail projectId={projectId} folderId={folderId} />
}

const mockInMemoryFolderMove = (initialFolders: Folder[]) => {
  let currentFolders = [...initialFolders]
  vi.spyOn(fetchFoldersModule, 'fetchFolders').mockImplementation(async () =>
    Promise.resolve(currentFolders),
  )
  return vi
    .spyOn(updateFolderModule, 'updateFolder')
    .mockImplementation(async (_projectId, variables) => {
      const nextParentId = variables.parentId ?? null
      const target = currentFolders.find((f) => f.id === variables.folderId)
      if (target === undefined) {
        throw new Error('Folder not found')
      }
      const updated: Folder = {
        ...target,
        parent_id: nextParentId,
        updated_at: '2026-12-16T09:00:00Z',
      }
      currentFolders = currentFolders.map((f) =>
        f.id === updated.id ? updated : f,
      )
      return Promise.resolve(updated)
    })
}

const openActiveFolderActionsMenu = (folderName: string) => {
  const buttons = screen.getAllByRole('button', {
    name: `Actions for ${folderName}`,
  })
  const trigger = buttons[buttons.length - 1]
  expect(trigger).toBeDefined()
  if (trigger !== undefined) {
    fireEvent.click(trigger)
  }
}

const renderProjectDetail = (
  projectId = '0195a1b2-c3d4-7000-8000-000000000001',
  initialEntry?: string,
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
      <MemoryRouter initialEntries={[initialEntry ?? `/projects/${projectId}`]}>
        <LocationDisplay />
        <Routes>
          <Route path="/projects/:projectId" element={<ProjectDetailRoute />} />
          <Route
            path="/projects/:projectId/folders/:folderId"
            element={<ProjectDetailRoute />}
          />
          <Route path="/projects" element={<div>Projects List Route</div>} />
        </Routes>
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
    await waitFor(() => {
      const createdButton = within(aside).getByRole('button', {
        name: 'Season 1',
      })
      expect(createdButton).toHaveAttribute('aria-current', 'location')
      expect(screen.getByTestId('location-pathname')).toHaveTextContent(
        `/projects/${initialProject.id}/folders/${createdFolder.id}`,
      )
    })
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Season 1' }),
    ).toBeInTheDocument()
    // Initial mount + single post-create invalidation (no duplicate refetch)
    expect(fetchFoldersSpy).toHaveBeenCalledTimes(2)
  })

  it('creates inside the active Folder from the Folders section + New folder button and hides the Folders section at level 3', async () => {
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

    // Selecting level-3 Folder hides the right-panel Folders section (and its + New folder button)
    fireEvent.click(
      await within(aside).findByRole('button', { name: 'Raw Takes' }),
    )
    expect(
      screen.queryByRole('region', { name: /^folders/i }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /new folder/i }),
    ).not.toBeInTheDocument()

    // Selecting level-1 Folder shows the Folders section and targets it with + New folder
    fireEvent.click(within(aside).getByRole('button', { name: 'Season 1' }))
    const foldersRegion = screen.getByRole('region', { name: /^folders/i })
    const sectionNewFolderButton = within(foldersRegion).getByRole('button', {
      name: /new folder/i,
    })
    expect(sectionNewFolderButton).toBeEnabled()

    fireEvent.click(sectionNewFolderButton)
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

    // Level-3 Folder overflow menu offers Rename and Delete, but not New folder
    fireEvent.click(
      within(aside).getByRole('button', { name: 'Actions for Raw Takes' }),
    )
    expect(
      await screen.findByRole('menuitem', { name: 'Rename' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Delete' })).toBeInTheDocument()
    expect(
      screen.queryByRole('menuitem', { name: 'New folder' }),
    ).not.toBeInTheDocument()
    fireEvent.keyDown(document, { key: 'Escape' })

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

  it('focuses the Folder from the URL and navigates when selecting Folders or Project root', async () => {
    const project = createProjectFixture({ folder_count: 2 })
    const season1 = createFolderFixture({
      id: 'f-season-1',
      name: 'Season 1',
    })
    const interviews = createFolderFixture({
      id: 'f-interviews',
      parent_id: season1.id,
      name: 'Interviews',
    })

    vi.spyOn(fetchProjectModule, 'fetchProject').mockResolvedValue(project)
    vi.spyOn(fetchFoldersModule, 'fetchFolders').mockResolvedValue([
      interviews,
      season1,
    ])

    renderProjectDetail(
      project.id,
      `/projects/${project.id}/folders/${interviews.id}`,
    )

    const aside = await screen.findByRole('complementary', {
      name: /folders/i,
    })
    expect(
      await within(aside).findByRole('button', { name: 'Interviews' }),
    ).toHaveAttribute('aria-current', 'location')
    expect(screen.getByTestId('location-pathname')).toHaveTextContent(
      `/projects/${project.id}/folders/${interviews.id}`,
    )

    // Clicking Season 1 updates the URL and active selection
    fireEvent.click(within(aside).getByRole('button', { name: 'Season 1' }))
    expect(screen.getByTestId('location-pathname')).toHaveTextContent(
      `/projects/${project.id}/folders/${season1.id}`,
    )
    expect(
      within(aside).getByRole('button', { name: 'Season 1' }),
    ).toHaveAttribute('aria-current', 'location')

    // Clicking Project root returns to /projects/:projectId
    fireEvent.click(
      within(aside).getByRole('button', { name: /project root/i }),
    )
    expect(screen.getByTestId('location-pathname')).toHaveTextContent(
      `/projects/${project.id}`,
    )
    expect(
      within(aside).getByRole('button', { name: /project root/i }),
    ).toHaveAttribute('aria-current', 'location')
  })

  it('displays right-panel breadcrumbs and active Folder header, and navigates via ancestor breadcrumbs', async () => {
    const project = createProjectFixture({ folder_count: 3 })
    const season1 = createFolderFixture({
      id: 'f-1',
      name: 'Season 1',
    })
    const episode1 = createFolderFixture({
      id: 'f-2',
      parent_id: season1.id,
      name: 'Episode 1',
    })
    const rawTakes = createFolderFixture({
      id: 'f-3',
      parent_id: episode1.id,
      name: 'Raw Takes',
    })

    vi.spyOn(fetchProjectModule, 'fetchProject').mockResolvedValue(project)
    vi.spyOn(fetchFoldersModule, 'fetchFolders').mockResolvedValue([
      rawTakes,
      episode1,
      season1,
    ])

    renderProjectDetail(
      project.id,
      `/projects/${project.id}/folders/${rawTakes.id}`,
    )

    const folderPath = await screen.findByRole('navigation', {
      name: /folder path/i,
    })
    expect(
      within(folderPath).getByRole('link', { name: 'Project root' }),
    ).toHaveAttribute('href', `/projects/${project.id}`)
    expect(
      within(folderPath).getByRole('link', { name: 'Season 1' }),
    ).toHaveAttribute('href', `/projects/${project.id}/folders/${season1.id}`)
    expect(
      within(folderPath).getByRole('link', { name: 'Episode 1' }),
    ).toHaveAttribute('href', `/projects/${project.id}/folders/${episode1.id}`)
    expect(within(folderPath).getByText('Raw Takes')).toHaveAttribute(
      'aria-current',
      'page',
    )

    // Active Folder header displays the active Folder title
    expect(
      screen.getByRole('heading', { name: 'Raw Takes' }),
    ).toBeInTheDocument()

    // Clicking an ancestor breadcrumb navigates there
    fireEvent.click(within(folderPath).getByRole('link', { name: 'Season 1' }))
    expect(screen.getByTestId('location-pathname')).toHaveTextContent(
      `/projects/${project.id}/folders/${season1.id}`,
    )
    expect(
      screen.getByRole('heading', { name: 'Season 1' }),
    ).toBeInTheDocument()

    // Clicking Project root returns to Project root without an active Folder header
    fireEvent.click(
      within(
        screen.getByRole('navigation', { name: /folder path/i }),
      ).getByRole('link', { name: 'Project root' }),
    )
    expect(screen.getByTestId('location-pathname')).toHaveTextContent(
      `/projects/${project.id}`,
    )
    expect(
      screen.queryByRole('heading', { level: 2, name: 'Season 1' }),
    ).not.toBeInTheDocument()
  })

  it('renders immediate child Folders newest-first as cards, shows empty state when leaf at depth < 3, and hides at depth 3', async () => {
    const project = createProjectFixture({ folder_count: 3 })
    const season2 = createFolderFixture({
      id: 'f-season-2',
      name: 'Season 2',
      created_at: '2026-12-15T12:00:00Z',
      updated_at: '2026-12-15T12:00:00Z',
    })
    const season1 = createFolderFixture({
      id: 'f-season-1',
      name: 'Season 1',
      created_at: '2026-12-15T10:00:00Z',
      updated_at: '2026-12-15T10:00:00Z',
    })
    const interviews = createFolderFixture({
      id: 'f-interviews',
      parent_id: season2.id,
      name: 'Interviews',
      created_at: '2026-12-15T12:05:00Z',
      updated_at: '2026-12-15T12:05:00Z',
    })

    vi.spyOn(fetchProjectModule, 'fetchProject').mockResolvedValue(project)
    vi.spyOn(fetchFoldersModule, 'fetchFolders').mockResolvedValue([
      interviews,
      season2,
      season1,
    ])

    renderProjectDetail(project.id)

    const foldersRegion = await screen.findByRole('region', {
      name: /^folders \(2\)$/i,
    })

    // Only immediate root children appear newest-first
    const cardLinks = within(foldersRegion).getAllByRole('link')
    expect(cardLinks.map((link) => link.getAttribute('href'))).toEqual([
      `/projects/${project.id}/folders/${season2.id}`,
      `/projects/${project.id}/folders/${season1.id}`,
    ])
    expect(cardLinks[0]).toHaveTextContent('Season 2')
    expect(cardLinks[0]).toHaveTextContent('1 folder')
    expect(cardLinks[1]).toHaveTextContent('Season 1')
    expect(cardLinks[1]).toHaveTextContent('0 folders')

    // Clicking a Folder card navigates into that Folder
    fireEvent.click(
      within(foldersRegion).getByRole('link', { name: /season 2/i }),
    )
    expect(screen.getByTestId('location-pathname')).toHaveTextContent(
      `/projects/${project.id}/folders/${season2.id}`,
    )

    // Now the grid shows Season 2's immediate child (Interviews)
    const nestedRegion = screen.getByRole('region', {
      name: /^folders \(1\)$/i,
    })
    expect(
      within(nestedRegion).getByRole('link', { name: /interviews/i }),
    ).toHaveAttribute(
      'href',
      `/projects/${project.id}/folders/${interviews.id}`,
    )

    // Card overflow menu opens Create Folder targeting that Folder
    fireEvent.click(
      within(nestedRegion).getByRole('button', {
        name: 'Actions for Interviews',
      }),
    )
    fireEvent.click(await screen.findByRole('menuitem', { name: 'New folder' }))
    const dialog = await screen.findByRole('dialog', { name: /new folder/i })
    expect(dialog).toHaveTextContent('Interviews')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }))

    // Navigating into a leaf level-2 Folder keeps the Folders (0) section visible with an empty state
    fireEvent.click(
      within(nestedRegion).getByRole('link', { name: /interviews/i }),
    )
    expect(screen.getByTestId('location-pathname')).toHaveTextContent(
      `/projects/${project.id}/folders/${interviews.id}`,
    )
    const emptyFoldersRegion = screen.getByRole('region', {
      name: /^folders \(0\)$/i,
    })
    expect(emptyFoldersRegion).toHaveTextContent(/no folders in interviews/i)
  })

  it('renders a dedicated Files section with prepared empty state at Project root and inside a Folder', async () => {
    const project = createProjectFixture({ folder_count: 1 })
    const season1 = createFolderFixture({
      id: 'f-season-1',
      name: 'Season 1',
    })

    vi.spyOn(fetchProjectModule, 'fetchProject').mockResolvedValue(project)
    vi.spyOn(fetchFoldersModule, 'fetchFolders').mockResolvedValue([season1])

    renderProjectDetail(project.id)

    const rootFilesRegion = await screen.findByRole('region', {
      name: /^files \(0\)$/i,
    })
    expect(rootFilesRegion).toHaveTextContent(/no files yet/i)
    expect(rootFilesRegion).toHaveTextContent(
      /audio and video files added to this project will appear here/i,
    )

    // Navigate into Season 1 and verify the Files section adapts to the active Folder
    fireEvent.click(
      within(screen.getByRole('region', { name: /^folders/i })).getByRole(
        'link',
        { name: /season 1/i },
      ),
    )

    const folderFilesRegion = await screen.findByRole('region', {
      name: /^files \(0\)$/i,
    })
    expect(folderFilesRegion).toHaveTextContent(/no files in season 1/i)
    expect(folderFilesRegion).toHaveTextContent(
      /audio and video files added to this folder will appear here/i,
    )
  })

  it('renders a Folder not found recovery state inside the Project contents panel for unknown Folder URLs', async () => {
    const project = createProjectFixture({ folder_count: 1 })
    const existing = createFolderFixture({
      id: 'f-existing',
      name: 'Season 1',
    })

    vi.spyOn(fetchProjectModule, 'fetchProject').mockResolvedValue(project)
    vi.spyOn(fetchFoldersModule, 'fetchFolders').mockResolvedValue([existing])

    renderProjectDetail(
      project.id,
      `/projects/${project.id}/folders/missing-folder-id`,
    )

    // Project header and left Folder tree remain intact
    expect(
      await screen.findByRole('heading', { name: 'Podcast Season 1' }),
    ).toBeInTheDocument()
    const aside = screen.getByRole('complementary', { name: /folders/i })
    expect(
      within(aside).getByRole('button', { name: 'Season 1' }),
    ).toBeInTheDocument()
    expect(
      within(aside).getByRole('button', { name: /project root/i }),
    ).not.toHaveAttribute('aria-current', 'location')

    // + New folder is not shown while viewing a missing Folder
    expect(
      screen.queryByRole('button', { name: /new folder/i }),
    ).not.toBeInTheDocument()

    // Right panel shows Folder not found with a recovery link back to /projects/:projectId
    expect(
      await screen.findByRole('heading', { name: /folder not found/i }),
    ).toBeInTheDocument()
    const backLink = screen.getByRole('link', { name: /back to project root/i })
    expect(backLink).toHaveAttribute('href', `/projects/${project.id}`)

    // Clicking the recovery link returns to the Project root contents
    fireEvent.click(backLink)
    expect(screen.getByTestId('location-pathname')).toHaveTextContent(
      `/projects/${project.id}`,
    )
    expect(
      screen.queryByRole('heading', { name: /folder not found/i }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('region', { name: /^folders \(1\)$/i }),
    ).toBeInTheDocument()
  })

  it('hides + New folder while loading a Folder URL and shows a folder error state when loading fails', async () => {
    const project = createProjectFixture({ folder_count: 1 })
    const season1 = createFolderFixture({
      id: 'f-season-1',
      name: 'Season 1',
    })

    vi.spyOn(fetchProjectModule, 'fetchProject').mockResolvedValue(project)
    let rejectFolders: ((reason?: unknown) => void) | undefined
    const foldersSpy = vi
      .spyOn(fetchFoldersModule, 'fetchFolders')
      .mockImplementationOnce(
        () =>
          new Promise((_, reject) => {
            rejectFolders = reject
          }),
      )
      .mockResolvedValueOnce([season1])

    renderProjectDetail(
      project.id,
      `/projects/${project.id}/folders/${season1.id}`,
    )

    // While folders are still pending on a Folder URL, + New folder is not shown
    expect(
      await screen.findByRole('heading', { name: 'Podcast Season 1' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /new folder/i }),
    ).not.toBeInTheDocument()

    // Rejecting folders shows the right-panel error state instead of Project root UI
    rejectFolders?.(
      new ApiError(
        new Response(null, { status: 500 }),
        'Internal Server Error',
      ),
    )

    expect(
      await screen.findByRole('heading', { name: /could not load folder/i }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /new folder/i }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('navigation', { name: /folder path/i }),
    ).not.toBeInTheDocument()

    // Retrying from the right panel recovers the active Folder view
    const retryButtons = screen.getAllByRole('button', { name: /retry/i })
    const contentsRetryButton = retryButtons[retryButtons.length - 1]
    expect(contentsRetryButton).toBeDefined()
    if (contentsRetryButton !== undefined) {
      fireEvent.click(contentsRetryButton)
    }

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Season 1' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /new folder/i })).toBeEnabled()
    expect(foldersSpy).toHaveBeenCalledTimes(2)
  })

  it('renames a depth-3 folder from the left tree overflow menu and updates tree, breadcrumbs, and header', async () => {
    const project = createProjectFixture({ folder_count: 3 })
    const level1 = createFolderFixture({ id: 'f-l1', name: 'Season 1' })
    const level2 = createFolderFixture({
      id: 'f-l2',
      parent_id: level1.id,
      name: 'Episode 1',
    })
    const level3 = createFolderFixture({
      id: 'f-l3',
      parent_id: level2.id,
      name: 'Raw Takes',
    })
    const renamedLevel3 = { ...level3, name: 'Master Takes' }

    vi.spyOn(fetchProjectModule, 'fetchProject').mockResolvedValue(project)
    vi.spyOn(fetchFoldersModule, 'fetchFolders')
      .mockResolvedValueOnce([level1, level2, level3])
      .mockResolvedValueOnce([level1, level2, renamedLevel3])
    const updateSpy = vi
      .spyOn(updateFolderModule, 'updateFolder')
      .mockResolvedValue(renamedLevel3)

    renderProjectDetail(
      project.id,
      `/projects/${project.id}/folders/${level3.id}`,
    )

    const treeNav = await screen.findByRole('navigation', {
      name: /folder tree/i,
    })
    const actionsButton = within(treeNav).getByRole('button', {
      name: 'Actions for Raw Takes',
    })
    fireEvent.click(actionsButton)

    // Depth-3 folders cannot nest further, so New folder is omitted.
    expect(
      screen.queryByRole('menuitem', { name: /new folder/i }),
    ).not.toBeInTheDocument()
    fireEvent.click(await screen.findByRole('menuitem', { name: /rename/i }))

    const dialog = await screen.findByRole('dialog', { name: /rename folder/i })
    const nameInput = within(dialog).getByLabelText(/name/i)
    expect(nameInput).toHaveValue('Raw Takes')

    fireEvent.change(nameInput, { target: { value: '  Master Takes  ' } })
    fireEvent.click(
      within(dialog).getByRole('button', { name: /save changes/i }),
    )

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(project.id, {
        folderId: level3.id,
        name: 'Master Takes',
      })
    })
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    expect(
      within(treeNav).getByRole('button', { name: 'Master Takes' }),
    ).toBeInTheDocument()
    expect(
      within(
        screen.getByRole('navigation', { name: /folder path/i }),
      ).getByText('Master Takes'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 2, name: 'Master Takes' }),
    ).toBeInTheDocument()
  })

  it('renames a folder from the right-panel folder card overflow menu', async () => {
    const project = createProjectFixture({ folder_count: 1 })
    const season1 = createFolderFixture({ id: 'f-s1', name: 'Season 1' })
    const renamed = { ...season1, name: 'Season One' }

    vi.spyOn(fetchProjectModule, 'fetchProject').mockResolvedValue(project)
    vi.spyOn(fetchFoldersModule, 'fetchFolders')
      .mockResolvedValueOnce([season1])
      .mockResolvedValueOnce([renamed])
    const updateSpy = vi
      .spyOn(updateFolderModule, 'updateFolder')
      .mockResolvedValue(renamed)

    renderProjectDetail(project.id)

    const foldersRegion = await screen.findByRole('region', {
      name: /^folders \(1\)$/i,
    })
    fireEvent.click(
      within(foldersRegion).getByRole('button', {
        name: 'Actions for Season 1',
      }),
    )
    fireEvent.click(await screen.findByRole('menuitem', { name: /rename/i }))

    const dialog = await screen.findByRole('dialog', { name: /rename folder/i })
    const nameInput = within(dialog).getByLabelText(/name/i)
    fireEvent.change(nameInput, { target: { value: 'Season One' } })
    fireEvent.click(
      within(dialog).getByRole('button', { name: /save changes/i }),
    )

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(project.id, {
        folderId: season1.id,
        name: 'Season One',
      })
    })
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    expect(
      within(foldersRegion).getByRole('heading', {
        level: 3,
        name: 'Season One',
      }),
    ).toBeInTheDocument()
  })

  it('renames the active folder from its header, validates input, and surfaces 409 conflicts inline', async () => {
    const project = createProjectFixture({ folder_count: 2 })
    const season1 = createFolderFixture({ id: 'f-s1', name: 'Season 1' })
    const season2 = createFolderFixture({ id: 'f-s2', name: 'Season 2' })
    const renamed = { ...season1, name: 'Season Alpha' }

    vi.spyOn(fetchProjectModule, 'fetchProject').mockResolvedValue(project)
    vi.spyOn(fetchFoldersModule, 'fetchFolders')
      .mockResolvedValueOnce([season1, season2])
      .mockResolvedValueOnce([renamed, season2])
    const updateSpy = vi
      .spyOn(updateFolderModule, 'updateFolder')
      .mockRejectedValueOnce(
        new ApiError(new Response(null, { status: 409 }), {
          detail: 'A folder with this name already exists here',
        }),
      )
      .mockResolvedValueOnce(renamed)

    renderProjectDetail(
      project.id,
      `/projects/${project.id}/folders/${season1.id}`,
    )

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Season 1' }),
    ).toBeInTheDocument()
    openActiveFolderActionsMenu('Season 1')
    fireEvent.click(await screen.findByRole('menuitem', { name: /^rename$/i }))

    const dialog = await screen.findByRole('dialog', { name: /rename folder/i })
    const nameInput = within(dialog).getByLabelText(/name/i)

    // Client-side validation rejects whitespace-only names.
    fireEvent.change(nameInput, { target: { value: '   ' } })
    fireEvent.click(
      within(dialog).getByRole('button', { name: /save changes/i }),
    )
    expect(
      await within(dialog).findByText(/folder name is required/i),
    ).toBeInTheDocument()
    expect(updateSpy).not.toHaveBeenCalled()

    // 409 Conflict renders inline and keeps the dialog open.
    fireEvent.change(nameInput, { target: { value: 'Season 2' } })
    fireEvent.click(
      within(dialog).getByRole('button', { name: /save changes/i }),
    )
    expect(
      await within(dialog).findByText(
        /a folder with this name already exists here/i,
      ),
    ).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    // Fixing the name and resubmitting succeeds.
    fireEvent.change(nameInput, { target: { value: 'Season Alpha' } })
    fireEvent.click(
      within(dialog).getByRole('button', { name: /save changes/i }),
    )

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(
      screen.getByRole('heading', { level: 2, name: 'Season Alpha' }),
    ).toBeInTheDocument()
  })

  it('deletes a folder from the left tree and right-panel grid and refreshes the project detail view', async () => {
    const project = createProjectFixture({ folder_count: 2 })
    const season1 = createFolderFixture({
      id: 'f-season-1',
      name: 'Season 1',
    })
    const season2 = createFolderFixture({
      id: 'f-season-2',
      name: 'Season 2',
    })

    vi.spyOn(fetchProjectModule, 'fetchProject')
      .mockResolvedValueOnce(project)
      .mockResolvedValueOnce(createProjectFixture({ folder_count: 1 }))
      .mockResolvedValueOnce(createProjectFixture({ folder_count: 0 }))
    vi.spyOn(fetchFoldersModule, 'fetchFolders')
      .mockResolvedValueOnce([season2, season1])
      .mockResolvedValueOnce([season1])
      .mockResolvedValueOnce([])
    const deleteSpy = vi
      .spyOn(deleteFolderModule, 'deleteFolder')
      .mockResolvedValue(undefined)

    renderProjectDetail(project.id)

    const aside = await screen.findByRole('complementary', {
      name: /folders/i,
    })
    await within(aside).findByRole('button', { name: 'Season 2' })
    expect(within(aside).queryByText('2')).not.toBeInTheDocument()

    // Delete Season 2 from left tree overflow menu
    fireEvent.click(
      within(aside).getByRole('button', { name: 'Actions for Season 2' }),
    )
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Delete' }))

    const treeConfirmDialog = await screen.findByRole('alertdialog', {
      name: /delete folder/i,
    })
    expect(treeConfirmDialog).toHaveTextContent(
      'All folders and files inside it will also be permanently deleted.',
    )
    fireEvent.click(
      within(treeConfirmDialog).getByRole('button', { name: 'Delete' }),
    )

    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith(project.id, season2.id)
      expect(
        within(aside).queryByRole('button', { name: 'Season 2' }),
      ).not.toBeInTheDocument()
    })
    expect(screen.getByTestId('location-pathname')).toHaveTextContent(
      `/projects/${project.id}`,
    )

    // Delete Season 1 from right-panel Folder grid overflow menu
    const foldersRegion = screen.getByRole('region', {
      name: /^folders \(1\)$/i,
    })
    fireEvent.click(
      within(foldersRegion).getByRole('button', {
        name: 'Actions for Season 1',
      }),
    )
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Delete' }))

    const gridConfirmDialog = await screen.findByRole('alertdialog', {
      name: /delete folder/i,
    })
    fireEvent.click(
      within(gridConfirmDialog).getByRole('button', { name: 'Delete' }),
    )

    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith(project.id, season1.id)
      expect(
        screen.getByRole('region', { name: /^folders \(0\)$/i }),
      ).toBeInTheDocument()
    })
  })

  it('deletes the active folder from its header and navigates to its parent or project root', async () => {
    const project = createProjectFixture({ folder_count: 2 })
    const season1 = createFolderFixture({
      id: 'f-season-1',
      name: 'Season 1',
    })
    const episode1 = createFolderFixture({
      id: 'f-episode-1',
      parent_id: season1.id,
      name: 'Episode 1',
    })

    vi.spyOn(fetchProjectModule, 'fetchProject')
      .mockResolvedValueOnce(project)
      .mockResolvedValueOnce(createProjectFixture({ folder_count: 1 }))
      .mockResolvedValueOnce(createProjectFixture({ folder_count: 0 }))
    vi.spyOn(fetchFoldersModule, 'fetchFolders')
      .mockResolvedValueOnce([episode1, season1])
      .mockResolvedValueOnce([season1])
      .mockResolvedValueOnce([])
    const deleteSpy = vi
      .spyOn(deleteFolderModule, 'deleteFolder')
      .mockResolvedValue(undefined)

    renderProjectDetail(
      project.id,
      `/projects/${project.id}/folders/${episode1.id}`,
    )

    // Wait for active nested folder header
    await screen.findByRole('heading', {
      level: 2,
      name: 'Episode 1',
    })
    openActiveFolderActionsMenu('Episode 1')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Delete' }))

    const firstDialog = await screen.findByRole('alertdialog', {
      name: /delete folder/i,
    })
    fireEvent.click(within(firstDialog).getByRole('button', { name: 'Delete' }))

    // Navigates back to parent Folder (Season 1)
    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith(project.id, episode1.id)
      expect(screen.getByTestId('location-pathname')).toHaveTextContent(
        `/projects/${project.id}/folders/${season1.id}`,
      )
    })

    // Now delete top-level Season 1 from its active header -> navigates to project root
    await screen.findByRole('heading', {
      level: 2,
      name: 'Season 1',
    })
    openActiveFolderActionsMenu('Season 1')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Delete' }))

    const secondDialog = await screen.findByRole('alertdialog', {
      name: /delete folder/i,
    })
    fireEvent.click(
      within(secondDialog).getByRole('button', { name: 'Delete' }),
    )

    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith(project.id, season1.id)
      expect(screen.getByTestId('location-pathname').textContent).toBe(
        `/projects/${project.id}`,
      )
    })
  })

  it('navigates to deleted ancestor parent or project root when an ancestor of the active folder is deleted', async () => {
    const project = createProjectFixture({ folder_count: 3 })
    const season1 = createFolderFixture({
      id: 'f-season-1',
      name: 'Season 1',
    })
    const episode1 = createFolderFixture({
      id: 'f-episode-1',
      parent_id: season1.id,
      name: 'Episode 1',
    })
    const rawTakes = createFolderFixture({
      id: 'f-raw-takes',
      parent_id: episode1.id,
      name: 'Raw Takes',
    })

    vi.spyOn(fetchProjectModule, 'fetchProject')
      .mockResolvedValueOnce(project)
      .mockResolvedValueOnce(createProjectFixture({ folder_count: 1 }))
    vi.spyOn(fetchFoldersModule, 'fetchFolders')
      .mockResolvedValueOnce([rawTakes, episode1, season1])
      .mockResolvedValueOnce([season1])
    vi.spyOn(deleteFolderModule, 'deleteFolder').mockResolvedValue(undefined)

    renderProjectDetail(
      project.id,
      `/projects/${project.id}/folders/${rawTakes.id}`,
    )

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Raw Takes' }),
    ).toBeInTheDocument()

    // Delete ancestor Episode 1 from the left tree -> navigates to Season 1
    const aside = screen.getByRole('complementary', { name: /folders/i })
    fireEvent.click(
      within(aside).getByRole('button', { name: 'Actions for Episode 1' }),
    )
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Delete' }))

    const dialog = await screen.findByRole('alertdialog', {
      name: /delete folder/i,
    })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }))

    await waitFor(() => {
      expect(screen.getByTestId('location-pathname')).toHaveTextContent(
        `/projects/${project.id}/folders/${season1.id}`,
      )
    })
  })

  it('toggles parent Folder collapse/expand without interfering with navigation and syncs desktop aside with mobile sheet', async () => {
    const project = createProjectFixture({ folder_count: 4 })
    const { season1, episode1, rawTakes } = createNestedFolderChain()
    const season2 = createFolderFixture({
      id: 'f-season-2',
      name: 'Season 2',
      created_at: '2026-12-15T09:00:00Z',
    })

    vi.spyOn(fetchProjectModule, 'fetchProject').mockResolvedValue(project)
    vi.spyOn(fetchFoldersModule, 'fetchFolders').mockResolvedValue([
      rawTakes,
      episode1,
      season1,
      season2,
    ])

    renderProjectDetail(project.id)

    const aside = await screen.findByRole('complementary', {
      name: /folders/i,
    })

    // Parent Folders render accessible toggles; leaf Folders do not
    const collapseSeason1 = await within(aside).findByRole('button', {
      name: 'Collapse Season 1',
    })
    expect(collapseSeason1).toHaveAttribute('aria-expanded', 'true')
    expect(
      within(aside).getByRole('button', { name: 'Collapse Episode 1' }),
    ).toHaveAttribute('aria-expanded', 'true')
    expect(
      within(aside).queryByRole('button', {
        name: /(collapse|expand) raw takes/i,
      }),
    ).not.toBeInTheDocument()
    expect(
      within(aside).queryByRole('button', {
        name: /(collapse|expand) season 2/i,
      }),
    ).not.toBeInTheDocument()

    // Collapsing Season 1 hides its descendants without changing the active route
    fireEvent.click(collapseSeason1)

    expect(
      within(aside).queryByRole('button', { name: 'Episode 1' }),
    ).not.toBeInTheDocument()
    expect(
      within(aside).queryByRole('button', { name: 'Raw Takes' }),
    ).not.toBeInTheDocument()
    expect(
      within(aside).getByRole('button', { name: 'Expand Season 1' }),
    ).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByTestId('location-pathname')).toHaveTextContent(
      `/projects/${project.id}`,
    )

    // Clicking the collapsed parent Folder name navigates without expanding it
    fireEvent.click(within(aside).getByRole('button', { name: 'Season 1' }))
    expect(screen.getByTestId('location-pathname')).toHaveTextContent(
      `/projects/${project.id}/folders/${season1.id}`,
    )
    expect(
      within(aside).getByRole('button', { name: 'Expand Season 1' }),
    ).toHaveAttribute('aria-expanded', 'false')
    expect(
      within(aside).queryByRole('button', { name: 'Episode 1' }),
    ).not.toBeInTheDocument()

    // Mobile sheet reflects the same collapsed state and expanding there syncs back to desktop
    fireEvent.click(screen.getByRole('button', { name: /^folders$/i }))
    const sheet = await screen.findByRole('dialog', { name: /folders/i })
    expect(
      within(sheet).queryByRole('button', { name: 'Episode 1' }),
    ).not.toBeInTheDocument()

    const expandInSheet = within(sheet).getByRole('button', {
      name: 'Expand Season 1',
    })
    expect(expandInSheet).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(expandInSheet)

    expect(
      within(sheet).getByRole('button', { name: 'Episode 1' }),
    ).toBeInTheDocument()
    expect(
      within(sheet).getByRole('button', { name: 'Raw Takes' }),
    ).toBeInTheDocument()

    // Close the mobile sheet and confirm the desktop aside reflects the expanded state
    fireEvent.click(within(sheet).getByRole('button', { name: /close/i }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(
      within(aside).getByRole('button', { name: 'Episode 1' }),
    ).toBeInTheDocument()
    expect(
      within(aside).getByRole('button', { name: 'Raw Takes' }),
    ).toBeInTheDocument()
  })

  it('auto-expands ancestor Folders when navigating to a nested Folder via cards or breadcrumbs', async () => {
    const project = createProjectFixture({ folder_count: 3 })
    const { season1, episode1, rawTakes } = createNestedFolderChain()

    vi.spyOn(fetchProjectModule, 'fetchProject').mockResolvedValue(project)
    vi.spyOn(fetchFoldersModule, 'fetchFolders').mockResolvedValue([
      rawTakes,
      episode1,
      season1,
    ])

    renderProjectDetail(project.id)

    const aside = await screen.findByRole('complementary', {
      name: /folders/i,
    })

    // Collapse Episode 1 first, then Season 1
    fireEvent.click(
      await within(aside).findByRole('button', { name: 'Collapse Episode 1' }),
    )
    fireEvent.click(
      within(aside).getByRole('button', { name: 'Collapse Season 1' }),
    )
    expect(
      within(aside).queryByRole('button', { name: 'Episode 1' }),
    ).not.toBeInTheDocument()

    // Drill down via right-panel cards: Season 1 -> Episode 1 -> Raw Takes
    fireEvent.click(
      within(screen.getByRole('region', { name: /^folders/i })).getByRole(
        'link',
        { name: /season 1/i },
      ),
    )
    fireEvent.click(
      within(screen.getByRole('region', { name: /^folders/i })).getByRole(
        'link',
        { name: /episode 1/i },
      ),
    )

    // Navigating to Episode 1 auto-expands Season 1, while Episode 1 itself stays collapsed
    expect(
      within(aside).getByRole('button', { name: 'Episode 1' }),
    ).toHaveAttribute('aria-current', 'location')
    expect(
      within(aside).getByRole('button', { name: 'Collapse Season 1' }),
    ).toHaveAttribute('aria-expanded', 'true')
    expect(
      within(aside).getByRole('button', { name: 'Expand Episode 1' }),
    ).toHaveAttribute('aria-expanded', 'false')

    // Navigating to Raw Takes auto-expands Episode 1 as well
    fireEvent.click(
      within(screen.getByRole('region', { name: /^folders/i })).getByRole(
        'link',
        { name: /raw takes/i },
      ),
    )
    expect(
      within(aside).getByRole('button', { name: 'Raw Takes' }),
    ).toHaveAttribute('aria-current', 'location')
    expect(
      within(aside).getByRole('button', { name: 'Collapse Episode 1' }),
    ).toHaveAttribute('aria-expanded', 'true')

    // Manually collapsing Season 1 while staying on Raw Takes is respected
    fireEvent.click(
      within(aside).getByRole('button', { name: 'Collapse Season 1' }),
    )
    expect(
      within(aside).queryByRole('button', { name: 'Raw Takes' }),
    ).not.toBeInTheDocument()

    // Navigating via the Episode 1 breadcrumb auto-expands Season 1 again
    const breadcrumb = screen.getByRole('navigation', { name: /folder path/i })
    fireEvent.click(within(breadcrumb).getByRole('link', { name: 'Episode 1' }))
    expect(
      within(aside).getByRole('button', { name: 'Episode 1' }),
    ).toHaveAttribute('aria-current', 'location')
    expect(
      within(aside).getByRole('button', { name: 'Collapse Season 1' }),
    ).toHaveAttribute('aria-expanded', 'true')
  })

  it('auto-expands collapsed ancestor Folders when creating a nested Folder', async () => {
    const project = createProjectFixture({ folder_count: 2 })
    const { season1, episode1, rawTakes } = createNestedFolderChain()
    const episode2 = createFolderFixture({
      id: 'f-episode-2',
      parent_id: season1.id,
      name: 'Episode 2',
      created_at: '2026-12-15T12:05:00Z',
    })

    vi.spyOn(fetchProjectModule, 'fetchProject').mockResolvedValue(project)
    vi.spyOn(fetchFoldersModule, 'fetchFolders')
      .mockResolvedValueOnce([episode1, season1])
      .mockResolvedValueOnce([episode2, episode1, season1])
      .mockResolvedValue([rawTakes, episode2, episode1, season1])
    vi.spyOn(createFolderModule, 'createFolder')
      .mockResolvedValueOnce(episode2)
      .mockResolvedValueOnce(rawTakes)

    renderProjectDetail(project.id)

    const aside = await screen.findByRole('complementary', {
      name: /folders/i,
    })

    // Collapse Season 1, then create Episode 2 inside it via its overflow menu
    fireEvent.click(
      await within(aside).findByRole('button', { name: 'Collapse Season 1' }),
    )
    expect(
      within(aside).queryByRole('button', { name: 'Episode 1' }),
    ).not.toBeInTheDocument()

    fireEvent.click(
      within(aside).getByRole('button', { name: 'Actions for Season 1' }),
    )
    fireEvent.click(await screen.findByRole('menuitem', { name: 'New folder' }))

    const dialog1 = await screen.findByRole('dialog', { name: /new folder/i })
    fireEvent.change(within(dialog1).getByLabelText('Name'), {
      target: { value: 'Episode 2' },
    })
    fireEvent.click(
      within(dialog1).getByRole('button', { name: 'Create folder' }),
    )

    // Season 1 auto-expands so the newly created Episode 2 is visible and active
    await waitFor(() => {
      const createdEpisode2 = within(aside).getByRole('button', {
        name: 'Episode 2',
      })
      expect(createdEpisode2).toHaveAttribute('aria-current', 'location')
      expect(
        within(aside).getByRole('button', { name: 'Collapse Season 1' }),
      ).toHaveAttribute('aria-expanded', 'true')
    })

    // Navigate to Episode 1, collapse Season 1, then create Raw Takes inside Episode 1 via + New folder
    fireEvent.click(within(aside).getByRole('button', { name: 'Episode 1' }))
    fireEvent.click(
      within(aside).getByRole('button', { name: 'Collapse Season 1' }),
    )
    expect(
      within(aside).queryByRole('button', { name: 'Episode 1' }),
    ).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /new folder/i }))
    const dialog2 = await screen.findByRole('dialog', { name: /new folder/i })
    fireEvent.change(within(dialog2).getByLabelText('Name'), {
      target: { value: 'Raw Takes' },
    })
    fireEvent.click(
      within(dialog2).getByRole('button', { name: 'Create folder' }),
    )

    // Both Season 1 and Episode 1 are expanded so Raw Takes is visible and active
    await waitFor(() => {
      expect(
        within(aside).getByRole('button', { name: 'Raw Takes' }),
      ).toHaveAttribute('aria-current', 'location')
    })
    expect(
      within(aside).getByRole('button', { name: 'Collapse Season 1' }),
    ).toHaveAttribute('aria-expanded', 'true')
    expect(
      within(aside).getByRole('button', { name: 'Collapse Episode 1' }),
    ).toHaveAttribute('aria-expanded', 'true')
  })

  it('searches folders within the active subtree, shows relative paths, keeps left tree unfiltered, and handles empty state and clear button', async () => {
    const project = createProjectFixture({ folder_count: 5 })
    const season1 = createFolderFixture({
      id: 'f-season-1',
      name: 'Season 1',
      created_at: '2026-12-15T09:00:00Z',
    })
    const ep1 = createFolderFixture({
      id: 'f-ep-1',
      parent_id: 'f-season-1',
      name: 'Episode 1',
      created_at: '2026-12-15T10:00:00Z',
    })
    const notesS1 = createFolderFixture({
      id: 'f-notes-1',
      parent_id: 'f-ep-1',
      name: 'Notes',
      created_at: '2026-12-15T11:00:00Z',
    })
    const season2 = createFolderFixture({
      id: 'f-season-2',
      name: 'Season 2',
      created_at: '2026-12-15T12:00:00Z',
    })
    const notesS2 = createFolderFixture({
      id: 'f-notes-2',
      parent_id: 'f-season-2',
      name: 'Notes',
      created_at: '2026-12-15T13:00:00Z',
    })

    vi.spyOn(fetchProjectModule, 'fetchProject').mockResolvedValue(project)
    vi.spyOn(fetchFoldersModule, 'fetchFolders').mockResolvedValue([
      notesS2,
      season2,
      notesS1,
      ep1,
      season1,
    ])

    renderProjectDetail(project.id)

    const searchInput = await screen.findByPlaceholderText(
      /search folders and files in podcast season 1/i,
    )
    expect(
      screen.queryByRole('button', { name: /clear search/i }),
    ).not.toBeInTheDocument()

    // Search at project root finds both nested "Notes" folders newest-first with relative paths
    fireEvent.change(searchInput, { target: { value: 'notes' } })

    const clearButton = screen.getByRole('button', { name: /clear search/i })
    const foldersRegion = screen.getByRole('region', {
      name: /^folders \(2\)$/i,
    })
    const links = within(foldersRegion).getAllByRole('link')
    expect(links).toHaveLength(2)
    expect(links[0]).toHaveAttribute(
      'href',
      `/projects/${project.id}/folders/${notesS2.id}`,
    )
    expect(links[0]).toHaveTextContent('Notes')
    expect(links[0]).toHaveTextContent('Season 2')
    expect(links[1]).toHaveAttribute(
      'href',
      `/projects/${project.id}/folders/${notesS1.id}`,
    )
    expect(links[1]).toHaveTextContent('Notes')
    expect(links[1]).toHaveTextContent('Season 1 / Episode 1')

    // Left panel Folder tree remains unfiltered
    const aside = screen.getByRole('complementary', { name: /folders/i })
    expect(
      within(aside).getByRole('button', { name: 'Season 1' }),
    ).toBeInTheDocument()
    expect(
      within(aside).getByRole('button', { name: 'Season 2' }),
    ).toBeInTheDocument()

    // Non-matching query displays unified empty state
    fireEvent.change(searchInput, { target: { value: 'nonexistent' } })
    expect(
      screen.getByRole('heading', { name: /no matching folders or files/i }),
    ).toBeInTheDocument()

    // Clicking clear button restores normal folder listing
    fireEvent.click(clearButton)
    expect(searchInput).toHaveValue('')
    expect(
      screen.getByRole('region', { name: /^folders \(2\)$/i }),
    ).toBeInTheDocument()

    // Navigate into Season 1 and verify subtree scoping & context-aware placeholder
    fireEvent.click(within(aside).getByRole('button', { name: 'Season 1' }))
    const seasonSearchInput = await screen.findByPlaceholderText(
      /search folders and files in season 1/i,
    )
    fireEvent.change(seasonSearchInput, { target: { value: 'notes' } })

    const scopedRegion = screen.getByRole('region', {
      name: /^folders \(1\)$/i,
    })
    const scopedLinks = within(scopedRegion).getAllByRole('link')
    expect(scopedLinks).toHaveLength(1)
    expect(scopedLinks[0]).toHaveAttribute(
      'href',
      `/projects/${project.id}/folders/${notesS1.id}`,
    )
    expect(scopedLinks[0]).toHaveTextContent('Episode 1')
    expect(scopedLinks[0]).not.toHaveTextContent('Season 1')
  })

  it('clears search query automatically when navigating via search result, tree item, or breadcrumb', async () => {
    const project = createProjectFixture({ folder_count: 3 })
    const season1 = createFolderFixture({
      id: 'f-season-1',
      name: 'Season 1',
      created_at: '2026-12-15T09:00:00Z',
    })
    const ep1 = createFolderFixture({
      id: 'f-ep-1',
      parent_id: 'f-season-1',
      name: 'Episode 1',
      created_at: '2026-12-15T10:00:00Z',
    })
    const season2 = createFolderFixture({
      id: 'f-season-2',
      name: 'Season 2',
      created_at: '2026-12-15T11:00:00Z',
    })

    vi.spyOn(fetchProjectModule, 'fetchProject').mockResolvedValue(project)
    vi.spyOn(fetchFoldersModule, 'fetchFolders').mockResolvedValue([
      season2,
      ep1,
      season1,
    ])

    renderProjectDetail(project.id)

    // 1. Navigate via search result
    const searchInput = await screen.findByPlaceholderText(
      /search folders and files in podcast season 1/i,
    )
    fireEvent.change(searchInput, { target: { value: 'episode' } })
    const resultLink = within(
      screen.getByRole('region', { name: /^folders \(1\)$/i }),
    ).getByRole('link', { name: /episode 1/i })
    fireEvent.click(resultLink)

    expect(screen.getByTestId('location-pathname')).toHaveTextContent(
      `/projects/${project.id}/folders/${ep1.id}`,
    )
    const epSearchInput = screen.getByPlaceholderText(
      /search folders and files in episode 1/i,
    )
    expect(epSearchInput).toHaveValue('')

    // 2. Navigate via breadcrumb
    fireEvent.change(epSearchInput, { target: { value: 'anything' } })
    expect(epSearchInput).toHaveValue('anything')
    const breadcrumb = screen.getByRole('navigation', { name: /folder path/i })
    fireEvent.click(within(breadcrumb).getByRole('link', { name: 'Season 1' }))

    const s1SearchInput = screen.getByPlaceholderText(
      /search folders and files in season 1/i,
    )
    expect(s1SearchInput).toHaveValue('')

    // 3. Navigate via left tree item
    fireEvent.change(s1SearchInput, { target: { value: 'ep' } })
    expect(s1SearchInput).toHaveValue('ep')
    const aside = screen.getByRole('complementary', { name: /folders/i })
    fireEvent.click(within(aside).getByRole('button', { name: 'Season 2' }))

    const s2SearchInput = screen.getByPlaceholderText(
      /search folders and files in season 2/i,
    )
    expect(s2SearchInput).toHaveValue('')
  })

  it('triggers Move from left tree, folder card, and active folder header, and disables invalid destinations', async () => {
    const project = createProjectFixture({ folder_count: 6 })
    // Tree A: Season 1 (depth 1) -> Episode 1 (depth 2) -> Raw Takes (depth 3)
    const { season1, episode1, rawTakes } = createNestedFolderChain()
    // Tree B: Archive (depth 1) -> 2025 (depth 2) -> Q1 (depth 3)
    const archive = createFolderFixture({
      id: 'f-archive',
      name: 'Archive',
      created_at: '2026-12-15T13:00:00Z',
    })
    const year2025 = createFolderFixture({
      id: 'f-2025',
      parent_id: archive.id,
      name: '2025',
      created_at: '2026-12-15T14:00:00Z',
    })
    const q1 = createFolderFixture({
      id: 'f-q1',
      parent_id: year2025.id,
      name: 'Q1',
      created_at: '2026-12-15T15:00:00Z',
    })

    vi.spyOn(fetchProjectModule, 'fetchProject').mockResolvedValue(project)
    vi.spyOn(fetchFoldersModule, 'fetchFolders').mockResolvedValue([
      q1,
      year2025,
      archive,
      rawTakes,
      episode1,
      season1,
    ])

    renderProjectDetail(project.id)

    // 1. Trigger Move for Episode 1 (subtree height 2) from left tree overflow menu
    const aside = await screen.findByRole('complementary', { name: /folders/i })
    fireEvent.click(
      within(aside).getByRole('button', { name: 'Actions for Episode 1' }),
    )
    fireEvent.click(await screen.findByRole('menuitem', { name: /^move$/i }))

    const dialog = await screen.findByRole('dialog', { name: /move folder/i })
    const radiogroup = within(dialog).getByRole('radiogroup', {
      name: /destination folder/i,
    })

    // Season 1 is Episode 1's current parent -> disabled ("Current location")
    const season1Option = within(radiogroup).getByRole('radio', {
      name: /season 1/i,
    })
    expect(season1Option).toBeDisabled()
    expect(season1Option).toHaveTextContent(/current location/i)

    // Episode 1 is itself -> disabled ("Current folder")
    const episode1Option = within(radiogroup).getByRole('radio', {
      name: /episode 1/i,
    })
    expect(episode1Option).toBeDisabled()
    expect(episode1Option).toHaveTextContent(/current folder/i)

    // Raw Takes is a descendant -> disabled ("Inside this folder")
    const rawTakesOption = within(radiogroup).getByRole('radio', {
      name: /raw takes/i,
    })
    expect(rawTakesOption).toBeDisabled()
    expect(rawTakesOption).toHaveTextContent(/inside this folder/i)

    // 2025 (depth 2) + Episode 1 (subtree height 2) = 4 > 3 -> disabled ("Exceeds 3-level limit")
    const year2025Option = within(radiogroup).getByRole('radio', {
      name: /2025/i,
    })
    expect(year2025Option).toBeDisabled()
    expect(year2025Option).toHaveTextContent(/exceeds 3-level limit/i)

    // Archive (depth 1) + Episode 1 (subtree height 2) = 3 <= 3 -> enabled!
    expect(
      within(radiogroup).getByRole('radio', { name: /archive/i }),
    ).toBeEnabled()
    // Project root (depth 0) -> enabled!
    expect(
      within(radiogroup).getByRole('radio', { name: /project root/i }),
    ).toBeEnabled()

    // Submit is disabled until a valid destination is selected
    expect(
      within(dialog).getByRole('button', { name: /^move$/i }),
    ).toBeDisabled()

    fireEvent.click(within(dialog).getByRole('button', { name: /cancel/i }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    // 2. Trigger Move from right-panel Folder card overflow menu
    const foldersRegion = screen.getByRole('region', {
      name: /^folders \(2\)$/i,
    })
    fireEvent.click(
      within(foldersRegion).getByRole('button', {
        name: 'Actions for Season 1',
      }),
    )
    fireEvent.click(await screen.findByRole('menuitem', { name: /^move$/i }))
    expect(
      await screen.findByRole('dialog', { name: /move folder/i }),
    ).toHaveTextContent(/choose a destination for “season 1”/i)
    fireEvent.click(screen.getByRole('button', { name: /cancel/i }))

    // 3. Navigate into Season 1 and trigger Move from active Folder header
    fireEvent.click(within(aside).getByRole('button', { name: 'Season 1' }))
    await screen.findByRole('heading', { level: 2, name: 'Season 1' })
    openActiveFolderActionsMenu('Season 1')
    expect(
      screen.queryByRole('menuitem', { name: /new folder/i }),
    ).not.toBeInTheDocument()
    fireEvent.click(await screen.findByRole('menuitem', { name: /^move$/i }))
    const headerDialog = await screen.findByRole('dialog', {
      name: /move folder/i,
    })
    // Project root is disabled for Season 1 because it's already at Project root
    expect(
      within(headerDialog).getByRole('radio', { name: /project root/i }),
    ).toBeDisabled()
  })

  it('moves a folder to another folder and back to project root, refreshing tree, breadcrumbs, and workspace', async () => {
    const project = createProjectFixture({ folder_count: 3 })
    const season1 = createFolderFixture({
      id: 'f-season-1',
      name: 'Season 1',
      created_at: '2026-12-15T10:00:00Z',
    })
    const episode1 = createFolderFixture({
      id: 'f-episode-1',
      parent_id: season1.id,
      name: 'Episode 1',
      created_at: '2026-12-15T11:00:00Z',
    })
    const archive = createFolderFixture({
      id: 'f-archive',
      name: 'Archive',
      created_at: '2026-12-15T12:00:00Z',
    })

    let currentFolders = [archive, episode1, season1]
    vi.spyOn(fetchProjectModule, 'fetchProject').mockResolvedValue(project)
    vi.spyOn(fetchFoldersModule, 'fetchFolders').mockImplementation(() =>
      Promise.resolve(currentFolders),
    )
    const updateSpy = vi
      .spyOn(updateFolderModule, 'updateFolder')
      .mockImplementation((_projectId, { folderId, parentId }) => {
        const target = currentFolders.find((f) => f.id === folderId)
        if (target === undefined) {
          return Promise.reject(new Error(`Folder ${folderId} not found`))
        }
        const updated: Folder = {
          ...target,
          parent_id: parentId ?? null,
          updated_at: '2026-12-16T00:00:00Z',
        }
        currentFolders = currentFolders.map((f) =>
          f.id === folderId ? updated : f,
        )
        return Promise.resolve(updated)
      })

    renderProjectDetail(
      project.id,
      `/projects/${project.id}/folders/${episode1.id}`,
    )

    // Initially breadcrumb shows Project root > Season 1 > Episode 1
    const breadcrumb = await screen.findByRole('navigation', {
      name: /folder path/i,
    })
    expect(
      within(breadcrumb).getByRole('link', { name: 'Season 1' }),
    ).toBeInTheDocument()

    // Move Episode 1 into Archive from the active Folder header
    openActiveFolderActionsMenu('Episode 1')
    fireEvent.click(await screen.findByRole('menuitem', { name: /^move$/i }))
    const dialog = await screen.findByRole('dialog', { name: /move folder/i })
    fireEvent.click(within(dialog).getByRole('radio', { name: /archive/i }))
    fireEvent.click(within(dialog).getByRole('button', { name: /^move$/i }))

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(updateSpy).toHaveBeenCalledWith(project.id, {
      folderId: episode1.id,
      parentId: archive.id,
    })

    // Breadcrumb now shows Archive instead of Season 1
    await waitFor(() => {
      const updatedBreadcrumb = screen.getByRole('navigation', {
        name: /folder path/i,
      })
      expect(
        within(updatedBreadcrumb).getByRole('link', { name: 'Archive' }),
      ).toBeInTheDocument()
      expect(
        within(updatedBreadcrumb).queryByRole('link', { name: 'Season 1' }),
      ).not.toBeInTheDocument()
    })

    // Now move Episode 1 back to Project root
    openActiveFolderActionsMenu('Episode 1')
    fireEvent.click(await screen.findByRole('menuitem', { name: /^move$/i }))
    const rootDialog = await screen.findByRole('dialog', {
      name: /move folder/i,
    })
    fireEvent.click(
      within(rootDialog).getByRole('radio', { name: /project root/i }),
    )
    fireEvent.click(within(rootDialog).getByRole('button', { name: /^move$/i }))

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    expect(updateSpy).toHaveBeenLastCalledWith(project.id, {
      folderId: episode1.id,
      parentId: null,
    })

    // Navigate to Project root and verify Episode 1 appears in the right-panel grid
    const aside = screen.getByRole('complementary', { name: /folders/i })
    fireEvent.click(
      within(aside).getByRole('button', { name: /project root/i }),
    )
    const rootFoldersRegion = await screen.findByRole('region', {
      name: /^folders \(3\)$/i,
    })
    expect(
      within(rootFoldersRegion).getByRole('link', { name: /episode 1/i }),
    ).toBeInTheDocument()
  })

  it('surfaces 409 Conflict errors inline in the Move modal without closing it', async () => {
    const project = createProjectFixture({ folder_count: 2 })
    const season1 = createFolderFixture({
      id: 'f-season-1',
      name: 'Season 1',
      created_at: '2026-12-15T10:00:00Z',
    })
    const archive = createFolderFixture({
      id: 'f-archive',
      name: 'Archive',
      created_at: '2026-12-15T11:00:00Z',
    })

    vi.spyOn(fetchProjectModule, 'fetchProject').mockResolvedValue(project)
    vi.spyOn(fetchFoldersModule, 'fetchFolders').mockResolvedValue([
      archive,
      season1,
    ])
    vi.spyOn(updateFolderModule, 'updateFolder').mockRejectedValue(
      new ApiError(new Response(null, { status: 409 }), {
        detail: 'A folder with this name already exists here',
      }),
    )

    renderProjectDetail(project.id)

    const aside = await screen.findByRole('complementary', { name: /folders/i })
    fireEvent.click(
      within(aside).getByRole('button', { name: 'Actions for Season 1' }),
    )
    fireEvent.click(await screen.findByRole('menuitem', { name: /^move$/i }))

    const dialog = await screen.findByRole('dialog', { name: /move folder/i })
    fireEvent.click(within(dialog).getByRole('radio', { name: /archive/i }))
    fireEvent.click(within(dialog).getByRole('button', { name: /^move$/i }))

    const alert = await within(dialog).findByRole('alert')
    expect(alert).toHaveTextContent(
      'A folder with this name already exists here',
    )
    // Modal remains open
    expect(
      screen.getByRole('dialog', { name: /move folder/i }),
    ).toBeInTheDocument()
  })

  it('moves a folder onto another folder and back to project root via drag-and-drop', async () => {
    const project = createProjectFixture({ folder_count: 3 })
    const season1 = createFolderFixture({
      id: 'f-season-1',
      name: 'Season 1',
      created_at: '2026-12-15T10:00:00Z',
    })
    const episode1 = createFolderFixture({
      id: 'f-episode-1',
      parent_id: season1.id,
      name: 'Episode 1',
      created_at: '2026-12-15T11:00:00Z',
    })
    const archive = createFolderFixture({
      id: 'f-archive',
      name: 'Archive',
      created_at: '2026-12-15T12:00:00Z',
    })

    vi.spyOn(fetchProjectModule, 'fetchProject').mockResolvedValue(project)
    const updateSpy = mockInMemoryFolderMove([archive, episode1, season1])

    renderProjectDetail(project.id)

    const aside = await screen.findByRole('complementary', { name: /folders/i })
    const episodeButton = within(aside).getByRole('button', {
      name: 'Episode 1',
    })
    const archiveButton = within(aside).getByRole('button', {
      name: 'Archive',
    })

    // Collapse Archive first to verify dropping into it expands it
    fireEvent.dragStart(episodeButton)
    expect(episodeButton).toHaveAttribute('data-dragging', 'true')
    expect(archiveButton).toHaveAttribute('data-drop-state', 'valid')

    fireEvent.dragOver(archiveButton)
    expect(archiveButton).toHaveAttribute('data-drop-state', 'valid-over')

    fireEvent.drop(archiveButton)

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(project.id, {
        folderId: episode1.id,
        parentId: archive.id,
      })
    })

    // Move Episode 1 to Project root via drag-and-drop on Project root button
    const rootButton = within(aside).getByRole('button', {
      name: /project root/i,
    })
    fireEvent.dragStart(
      within(aside).getByRole('button', { name: 'Episode 1' }),
    )
    fireEvent.dragOver(rootButton)
    expect(rootButton).toHaveAttribute('data-drop-state', 'valid-over')
    fireEvent.drop(rootButton)

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(project.id, {
        folderId: episode1.id,
        parentId: null,
      })
    })

    const rootFoldersRegion = await screen.findByRole('region', {
      name: /^folders \(3\)$/i,
    })
    expect(
      within(rootFoldersRegion).getByRole('link', { name: /episode 1/i }),
    ).toBeInTheDocument()
  })

  it('supports dragging folder cards onto another card and rejects invalid drop targets', async () => {
    const project = createProjectFixture({ folder_count: 5 })
    const { season1, episode1, rawTakes } = createNestedFolderChain()
    const archive = createFolderFixture({
      id: 'f-archive',
      name: 'Archive',
      created_at: '2026-12-15T13:00:00Z',
    })
    const nestedArchive = createFolderFixture({
      id: 'f-nested-archive',
      parent_id: archive.id,
      name: 'Nested Archive',
      created_at: '2026-12-15T14:00:00Z',
    })

    vi.spyOn(fetchProjectModule, 'fetchProject').mockResolvedValue(project)
    const updateSpy = mockInMemoryFolderMove([
      nestedArchive,
      archive,
      rawTakes,
      episode1,
      season1,
    ])

    renderProjectDetail(project.id)

    const aside = await screen.findByRole('complementary', { name: /folders/i })
    const foldersRegion = await screen.findByRole('region', {
      name: /^folders \(2\)$/i,
    })

    // Drag Season 1 (subtreeHeight = 3):
    // - self (Season 1), descendants (Episode 1, Raw Takes), current parent (Project root),
    //   and any target at depth >= 1 (Archive, Nested Archive) are all invalid
    const season1Card = within(foldersRegion).getByRole('link', {
      name: /season 1/i,
    })
    const archiveCard = within(foldersRegion).getByRole('link', {
      name: /archive/i,
    })
    const episode1TreeBtn = within(aside).getByRole('button', {
      name: 'Episode 1',
    })
    const rootTreeBtn = within(aside).getByRole('button', {
      name: /project root/i,
    })

    fireEvent.dragStart(season1Card)
    expect(archiveCard).toHaveAttribute('data-drop-state', 'invalid')
    expect(episode1TreeBtn).toHaveAttribute('data-drop-state', 'invalid')
    expect(rootTreeBtn).toHaveAttribute('data-drop-state', 'invalid')

    fireEvent.dragOver(archiveCard)
    expect(archiveCard).toHaveAttribute('data-drop-state', 'invalid-over')
    fireEvent.drop(archiveCard)

    fireEvent.dragStart(season1Card)
    fireEvent.drop(episode1TreeBtn)

    fireEvent.dragStart(season1Card)
    fireEvent.drop(rootTreeBtn)

    fireEvent.dragStart(season1Card)
    fireEvent.drop(season1Card)

    expect(updateSpy).not.toHaveBeenCalled()

    // Drag Nested Archive (leaf at depth 2) onto Season 1 card? Season 1 is depth 1 -> 1+1=2 <= 3 (valid!)
    // Actually let's drag Archive? Archive has subtreeHeight=2, Season 1 is depth 1 -> 1+2=3 <= 3 (valid!)
    fireEvent.dragStart(archiveCard)
    expect(season1Card).toHaveAttribute('data-drop-state', 'valid')
    fireEvent.dragOver(season1Card)
    expect(season1Card).toHaveAttribute('data-drop-state', 'valid-over')
    fireEvent.drop(season1Card)

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(project.id, {
        folderId: archive.id,
        parentId: season1.id,
      })
    })
  })

  it('surfaces a dismissible non-destructive error alert when a drag-and-drop move returns 409 Conflict', async () => {
    const project = createProjectFixture({ folder_count: 2 })
    const season1 = createFolderFixture({
      id: 'f-season-1',
      name: 'Season 1',
      created_at: '2026-12-15T10:00:00Z',
    })
    const archive = createFolderFixture({
      id: 'f-archive',
      name: 'Archive',
      created_at: '2026-12-15T11:00:00Z',
    })

    vi.spyOn(fetchProjectModule, 'fetchProject').mockResolvedValue(project)
    vi.spyOn(fetchFoldersModule, 'fetchFolders').mockResolvedValue([
      archive,
      season1,
    ])
    vi.spyOn(updateFolderModule, 'updateFolder').mockRejectedValue(
      new ApiError(new Response(null, { status: 409 }), {
        detail: 'A folder with this name already exists here',
      }),
    )

    renderProjectDetail(project.id)

    const aside = await screen.findByRole('complementary', { name: /folders/i })
    const season1Button = within(aside).getByRole('button', {
      name: 'Season 1',
    })
    const archiveButton = within(aside).getByRole('button', {
      name: 'Archive',
    })

    fireEvent.dragStart(season1Button)
    fireEvent.dragOver(archiveButton)
    fireEvent.drop(archiveButton)

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(
      'A folder with this name already exists here',
    )

    // Tree remains unchanged at root
    const rootFoldersRegion = screen.getByRole('region', {
      name: /^folders \(2\)$/i,
    })
    expect(
      within(rootFoldersRegion).getByRole('link', { name: /season 1/i }),
    ).toBeInTheDocument()
    expect(
      within(rootFoldersRegion).getByRole('link', { name: /archive/i }),
    ).toBeInTheDocument()

    // Error banner can be dismissed
    fireEvent.click(
      within(alert).getByRole('button', { name: /dismiss move error/i }),
    )
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
