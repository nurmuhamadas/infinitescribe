import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { TooltipProvider } from '@/components/ui/tooltip'
import type { ProjectFile } from '@/features/files'
import type { Folder, Project } from '@/features/projects'
import { httpClient } from '@/lib/http-client'
import {
  isTourMilestoneSeen,
  markTourMilestoneSeen,
  readTourState,
  TOUR_POPOVER_CLASS,
} from '@/lib/tour'
import { ThemeProvider } from '@/providers'
import { createCapabilitiesFixture } from '@/test/system-capabilities-fixture'

import { routes } from './index'

interface ProjectApiFixture {
  project: Project
  folders: Folder[]
  filesByFolder?: Record<string, ProjectFile[]>
}

const PROJECT_1_ID = '0195a1b2-c3d4-7000-8000-000000000001'
const PROJECT_2_ID = '0195a1b2-c3d4-7000-8000-000000000002'

const createProject = (overrides: Partial<Project> = {}): Project => ({
  id: PROJECT_1_ID,
  name: 'Podcast Season 1',
  description: 'Weekly interviews and transcripts.',
  folder_count: 0,
  file_count: 0,
  created_at: '2026-12-14T10:00:00Z',
  updated_at: '2026-12-15T12:30:00Z',
  ...overrides,
})

const createFolder = (overrides: Partial<Folder> = {}): Folder => ({
  id: 'folder-1',
  project_id: PROJECT_1_ID,
  parent_id: null,
  name: 'Season 1',
  created_at: '2026-12-15T10:00:00Z',
  updated_at: '2026-12-15T10:00:00Z',
  ...overrides,
})

const createFile = (overrides: Partial<ProjectFile> = {}): ProjectFile => ({
  id: 'file-1',
  project_id: PROJECT_1_ID,
  folder_id: null,
  name: 'episode-1.mp3',
  original_filename: 'episode-1.mp3',
  mime_type: 'audio/mpeg',
  size_bytes: 1_048_576,
  duration_seconds: 120,
  language: 'en',
  model_name: 'base',
  status: 'completed',
  progress_percent: 100,
  error_message: null,
  created_at: '2026-12-15T10:00:00Z',
  updated_at: '2026-12-15T10:00:00Z',
  ...overrides,
})

const mockProjectRoutesApi = (fixtures: Record<string, ProjectApiFixture>) =>
  vi.spyOn(httpClient, 'get').mockImplementation((path: string, options) => {
    const projectMatch = /^\/projects\/([^/]+)$/.exec(path)
    const projectFixture = projectMatch?.[1]
      ? fixtures[projectMatch[1]]
      : undefined
    if (projectFixture) {
      return Promise.resolve(projectFixture.project)
    }

    const foldersMatch = /^\/projects\/([^/]+)\/folders$/.exec(path)
    const foldersFixture = foldersMatch?.[1]
      ? fixtures[foldersMatch[1]]
      : undefined
    if (foldersFixture) {
      return Promise.resolve([...foldersFixture.folders])
    }

    const filesMatch = /^\/projects\/([^/]+)\/files$/.exec(path)
    const filesFixture = filesMatch?.[1] ? fixtures[filesMatch[1]] : undefined
    if (filesFixture) {
      const searchParams = options?.searchParams
      const folderId =
        searchParams &&
        typeof searchParams === 'object' &&
        !(searchParams instanceof URLSearchParams) &&
        !Array.isArray(searchParams)
          ? searchParams['folder_id']
          : undefined
      const key = typeof folderId === 'string' ? folderId : 'root'
      return Promise.resolve(filesFixture.filesByFolder?.[key] ?? [])
    }

    if (path === '/projects') {
      return Promise.resolve({
        items: Object.values(fixtures).map((fixture) => fixture.project),
        next_cursor: null,
      })
    }

    return Promise.resolve(createCapabilitiesFixture())
  })

const renderRouteTree = (initialPath: string) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const memoryRouter = createMemoryRouter(routes, {
    initialEntries: [initialPath],
  })

  const renderResult = render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <RouterProvider router={memoryRouter} />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  )

  return { memoryRouter, ...renderResult }
}

const getPopover = () => document.querySelector<HTMLElement>('.driver-popover')
const getPopoverTitle = () =>
  document.querySelector<HTMLElement>('.driver-popover-title')
const getPopoverDescription = () =>
  document.querySelector<HTMLElement>('.driver-popover-description')

const requireElement = (selector: string): Element => {
  const element = document.querySelector(selector)
  if (!element) {
    throw new Error(`Expected element matching "${selector}" to be present`)
  }
  return element
}

const getNextButton = () => requireElement('.driver-popover-next-btn')
const getCloseButton = () => requireElement('.driver-popover-close-btn')

describe('Project detail progressive 3-stage tour', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  afterEach(() => {
    window.localStorage.clear()
    vi.restoreAllMocks()
  })

  it('triggers Stage 1 on first visit to an empty Project and highlights New folder', async () => {
    mockProjectRoutesApi({
      [PROJECT_1_ID]: {
        project: createProject(),
        folders: [],
      },
    })

    renderRouteTree(`/projects/${PROJECT_1_ID}`)

    await waitFor(() => {
      expect(getPopover()).not.toBeNull()
    })

    expect(getPopover()).toHaveClass(TOUR_POPOVER_CLASS)
    expect(getPopoverTitle()?.textContent).toBe('Create a Folder')
    expect(getPopoverDescription()?.textContent).toMatch(/Folder/)
    expect(getPopoverDescription()?.textContent).toMatch(/File/)
    expect(
      document.querySelector('[data-tour="project-new-folder"]'),
    ).toHaveClass('driver-active-element')

    fireEvent.click(getNextButton())

    await waitFor(() => {
      expect(getPopover()).toBeNull()
    })
    expect(readTourState()).toEqual({ projectCreateFolder: true })
    expect(isTourMilestoneSeen('projectNestedFolders')).toBe(false)
    expect(isTourMilestoneSeen('projectDragAndDrop')).toBe(false)
  })

  it('does not trigger or fail Stage 1 when landing directly inside a depth-3 Folder', async () => {
    const level1 = createFolder({ id: 'f-1', name: 'Season 1' })
    const level2 = createFolder({
      id: 'f-2',
      parent_id: level1.id,
      name: 'Episode 1',
    })
    const level3 = createFolder({
      id: 'f-3',
      parent_id: level2.id,
      name: 'Raw Takes',
    })

    mockProjectRoutesApi({
      [PROJECT_1_ID]: {
        project: createProject({ folder_count: 3 }),
        folders: [level1, level2, level3],
      },
    })

    renderRouteTree(`/projects/${PROJECT_1_ID}/folders/${level3.id}`)

    expect(
      await screen.findByRole('heading', { name: 'Raw Takes' }),
    ).toBeInTheDocument()
    expect(
      document.querySelector('[data-tour="project-new-folder"]'),
    ).toBeNull()
    expect(getPopover()).toBeNull()
    expect(readTourState()).toEqual({})
  })

  it('triggers Stage 2 after Stage 1 is seen when a Folder card is already present', async () => {
    const season1 = createFolder({ id: 'f-1', name: 'Season 1' })

    mockProjectRoutesApi({
      [PROJECT_1_ID]: {
        project: createProject({ folder_count: 1 }),
        folders: [season1],
      },
    })

    renderRouteTree(`/projects/${PROJECT_1_ID}`)

    // Stage 1 runs first.
    await waitFor(() => {
      expect(getPopoverTitle()?.textContent).toBe('Create a Folder')
    })

    fireEvent.click(getNextButton())

    // Stage 2 immediately follows because a Folder card is visible.
    await waitFor(() => {
      expect(getPopoverTitle()?.textContent).toBe('Nested Folders')
    })

    const description = getPopoverDescription()?.textContent ?? ''
    expect(description).toMatch(/nested Folders/i)
    expect(description).toMatch(/3 levels deep/i)
    expect(description).not.toMatch(/subfolder/i)
    expect(
      document.querySelector('[data-tour="project-folder-card"]'),
    ).toHaveClass('driver-active-element')

    fireEvent.click(getNextButton())

    await waitFor(() => {
      expect(getPopover()).toBeNull()
    })
    expect(readTourState()).toEqual({
      projectCreateFolder: true,
      projectNestedFolders: true,
    })
    expect(isTourMilestoneSeen('projectDragAndDrop')).toBe(false)
  })

  it('triggers Stage 2 right after creating the first Folder in an empty Project', async () => {
    const createdFolder = createFolder({ id: 'f-new', name: 'Interviews' })
    const folders: Folder[] = []

    mockProjectRoutesApi({
      [PROJECT_1_ID]: {
        project: createProject(),
        folders,
      },
    })
    vi.spyOn(httpClient, 'post').mockImplementation(() => {
      folders.push(createdFolder)
      return Promise.resolve(createdFolder)
    })

    renderRouteTree(`/projects/${PROJECT_1_ID}`)

    // Complete Stage 1 on the empty Project.
    await waitFor(() => {
      expect(getPopoverTitle()?.textContent).toBe('Create a Folder')
    })
    fireEvent.click(getNextButton())
    await waitFor(() => {
      expect(getPopover()).toBeNull()
    })

    // Create the first Folder via the UI.
    fireEvent.click(screen.getByRole('button', { name: /new folder/i }))
    const nameInput = await screen.findByLabelText(/^name$/i)
    fireEvent.change(nameInput, { target: { value: 'Interviews' } })
    fireEvent.click(screen.getByRole('button', { name: /^create folder$/i }))

    // Stage 2 triggers on the newly rendered Folder card.
    await waitFor(() => {
      expect(getPopoverTitle()?.textContent).toBe('Nested Folders')
    })
    expect(
      document.querySelector('[data-tour="project-folder-card"]'),
    ).toHaveClass('driver-active-element')
  })

  it('triggers Stage 3 after Stage 2 when a nested Folder (depth >= 2) exists and highlights a draggable File row when no Folder cards are visible', async () => {
    markTourMilestoneSeen('projectCreateFolder')
    markTourMilestoneSeen('projectNestedFolders')

    const level1 = createFolder({ id: 'f-1', name: 'Season 1' })
    const level2 = createFolder({
      id: 'f-2',
      parent_id: level1.id,
      name: 'Episode 1',
    })
    const file = createFile({
      id: 'file-1',
      folder_id: level2.id,
      name: 'interview.mp3',
    })

    mockProjectRoutesApi({
      [PROJECT_1_ID]: {
        project: createProject({ folder_count: 2, file_count: 1 }),
        folders: [level1, level2],
        filesByFolder: {
          [level2.id]: [file],
        },
      },
    })

    renderRouteTree(`/projects/${PROJECT_1_ID}/folders/${level2.id}`)

    await waitFor(() => {
      expect(getPopoverTitle()?.textContent).toBe('Drag and drop to organize')
    })

    const description = getPopoverDescription()?.textContent ?? ''
    expect(description).toMatch(/Folders/)
    expect(description).toMatch(/Files/)
    expect(description).toMatch(/sidebar Folder tree/i)
    expect(description).toMatch(/breadcrumb/i)
    expect(description).not.toMatch(/subfolder/i)
    expect(
      document.querySelector('[data-tour="project-file-row"]'),
    ).toHaveClass('driver-active-element')

    fireEvent.click(getNextButton())

    await waitFor(() => {
      expect(getPopover()).toBeNull()
    })
    expect(readTourState()).toEqual({
      projectCreateFolder: true,
      projectNestedFolders: true,
      projectDragAndDrop: true,
    })
  })

  it('triggers Stage 3 when the Project has at least 1 Folder and 1 File', async () => {
    markTourMilestoneSeen('projectCreateFolder')
    markTourMilestoneSeen('projectNestedFolders')

    const folder = createFolder({ id: 'f-1', name: 'Season 1' })
    const file = createFile({ id: 'file-1', folder_id: null })

    mockProjectRoutesApi({
      [PROJECT_1_ID]: {
        project: createProject({ folder_count: 1, file_count: 1 }),
        folders: [folder],
        filesByFolder: { root: [file] },
      },
    })

    renderRouteTree(`/projects/${PROJECT_1_ID}`)

    await waitFor(() => {
      expect(getPopoverTitle()?.textContent).toBe('Drag and drop to organize')
    })
    expect(
      document.querySelector('[data-tour="project-folder-card"]'),
    ).toHaveClass('driver-active-element')
  })

  it('triggers Stage 3 when the Project has at least 2 Folders and 0 Files', async () => {
    markTourMilestoneSeen('projectCreateFolder')
    markTourMilestoneSeen('projectNestedFolders')

    const folder1 = createFolder({ id: 'f-1', name: 'Season 1' })
    const folder2 = createFolder({ id: 'f-2', name: 'Season 2' })

    mockProjectRoutesApi({
      [PROJECT_1_ID]: {
        project: createProject({ folder_count: 2, file_count: 0 }),
        folders: [folder1, folder2],
      },
    })

    renderRouteTree(`/projects/${PROJECT_1_ID}`)

    await waitFor(() => {
      expect(getPopoverTitle()?.textContent).toBe('Drag and drop to organize')
    })
    expect(
      document.querySelector('[data-tour="project-folder-card"]'),
    ).toHaveClass('driver-active-element')
  })

  it('does not trigger Stage 3 when inside an empty nested Folder with no visible draggable items', async () => {
    markTourMilestoneSeen('projectCreateFolder')
    markTourMilestoneSeen('projectNestedFolders')

    const level1 = createFolder({ id: 'f-1', name: 'Season 1' })
    const level2 = createFolder({
      id: 'f-2',
      parent_id: level1.id,
      name: 'Episode 1',
    })

    mockProjectRoutesApi({
      [PROJECT_1_ID]: {
        project: createProject({ folder_count: 2, file_count: 0 }),
        folders: [level1, level2],
      },
    })

    renderRouteTree(`/projects/${PROJECT_1_ID}/folders/${level2.id}`)

    expect(
      await screen.findByRole('heading', { name: 'Episode 1' }),
    ).toBeInTheDocument()
    expect(getPopover()).toBeNull()
    expect(isTourMilestoneSeen('projectDragAndDrop')).toBe(false)
  })

  it('marks only the dismissed stage as seen across close button, Escape, and backdrop click', async () => {
    const folder1 = createFolder({ id: 'f-1', name: 'Season 1' })
    const folder2 = createFolder({ id: 'f-2', name: 'Season 2' })

    mockProjectRoutesApi({
      [PROJECT_1_ID]: {
        project: createProject({ folder_count: 2 }),
        folders: [folder1, folder2],
      },
    })

    renderRouteTree(`/projects/${PROJECT_1_ID}`)

    // Stage 1: dismiss via × -> marks only projectCreateFolder seen, then Stage 2 opens.
    await waitFor(() => {
      expect(getPopoverTitle()?.textContent).toBe('Create a Folder')
    })
    fireEvent.click(getCloseButton())

    await waitFor(() => {
      expect(getPopoverTitle()?.textContent).toBe('Nested Folders')
    })
    expect(readTourState()).toEqual({ projectCreateFolder: true })

    // Stage 2: dismiss via Escape -> marks only projectNestedFolders seen, then Stage 3 opens.
    fireEvent.keyUp(window, { key: 'Escape' })

    await waitFor(() => {
      expect(getPopoverTitle()?.textContent).toBe('Drag and drop to organize')
    })
    expect(readTourState()).toEqual({
      projectCreateFolder: true,
      projectNestedFolders: true,
    })

    // Stage 3: dismiss via backdrop click -> marks projectDragAndDrop seen, no tour remains.
    fireEvent.click(requireElement('.driver-overlay path'))

    await waitFor(() => {
      expect(getPopover()).toBeNull()
    })
    expect(readTourState()).toEqual({
      projectCreateFolder: true,
      projectNestedFolders: true,
      projectDragAndDrop: true,
    })
  })

  it('tears down the overlay cleanly when unmounting without marking the active stage seen', async () => {
    mockProjectRoutesApi({
      [PROJECT_1_ID]: {
        project: createProject(),
        folders: [],
      },
    })

    const { memoryRouter } = renderRouteTree(`/projects/${PROJECT_1_ID}`)

    await waitFor(() => {
      expect(getPopover()).not.toBeNull()
      expect(document.querySelector('.driver-overlay')).not.toBeNull()
    })

    await act(async () => {
      await memoryRouter.navigate('/projects')
    })

    await waitFor(() => {
      expect(memoryRouter.state.location.pathname).toBe('/projects')
    })
    expect(getPopover()).toBeNull()
    expect(document.querySelector('.driver-overlay')).toBeNull()
    expect(document.body).not.toHaveClass('driver-active')
    expect(readTourState()).toEqual({})
  })

  it('persists seen stages globally in localStorage and never repeats them on a different Project', async () => {
    const project1Folder = createFolder({
      id: 'p1-f1',
      project_id: PROJECT_1_ID,
      name: 'Season 1',
    })
    const project2Folder1 = createFolder({
      id: 'p2-f1',
      project_id: PROJECT_2_ID,
      name: 'Alpha',
    })
    const project2Folder2 = createFolder({
      id: 'p2-f2',
      project_id: PROJECT_2_ID,
      name: 'Beta',
    })

    mockProjectRoutesApi({
      [PROJECT_1_ID]: {
        project: createProject({
          id: PROJECT_1_ID,
          name: 'Project One',
          folder_count: 1,
        }),
        folders: [project1Folder],
      },
      [PROJECT_2_ID]: {
        project: createProject({
          id: PROJECT_2_ID,
          name: 'Project Two',
          folder_count: 2,
        }),
        folders: [project2Folder1, project2Folder2],
      },
    })

    const { memoryRouter, unmount } = renderRouteTree(
      `/projects/${PROJECT_1_ID}`,
    )

    // Complete Stage 1 and Stage 2 on Project One.
    await waitFor(() => {
      expect(getPopoverTitle()?.textContent).toBe('Create a Folder')
    })
    fireEvent.click(getNextButton())

    await waitFor(() => {
      expect(getPopoverTitle()?.textContent).toBe('Nested Folders')
    })
    fireEvent.click(getNextButton())

    await waitFor(() => {
      expect(getPopover()).toBeNull()
    })
    expect(readTourState()).toEqual({
      projectCreateFolder: true,
      projectNestedFolders: true,
    })

    // Navigate to Project Two: Stages 1 & 2 must not repeat; only Stage 3 triggers.
    await act(async () => {
      await memoryRouter.navigate(`/projects/${PROJECT_2_ID}`)
    })

    await waitFor(() => {
      expect(getPopoverTitle()?.textContent).toBe('Drag and drop to organize')
    })
    fireEvent.click(getNextButton())

    await waitFor(() => {
      expect(getPopover()).toBeNull()
    })
    expect(readTourState()).toEqual({
      projectCreateFolder: true,
      projectNestedFolders: true,
      projectDragAndDrop: true,
    })

    unmount()

    // Reopening Project One must not replay any stage.
    renderRouteTree(`/projects/${PROJECT_1_ID}`)
    expect(
      await screen.findByRole('heading', { name: 'Project One' }),
    ).toBeInTheDocument()
    expect(getPopover()).toBeNull()
  })
})
