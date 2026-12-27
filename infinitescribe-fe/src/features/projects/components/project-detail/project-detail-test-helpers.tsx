/* eslint-disable react-refresh/only-export-components -- test harness module */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import {
  MemoryRouter,
  Route,
  Routes,
  useLocation,
  useParams,
} from 'react-router'
import { expect, vi } from 'vitest'

import { httpClient } from '@/lib/http-client'
import { markTourMilestoneSeen, TOUR_MILESTONES } from '@/lib/tour'

import * as fetchFoldersModule from '../../api/fetch-folders'
import * as updateFolderModule from '../../api/update-folder'
import type { Folder } from '../../types/folder'
import type { Project } from '../../types/project'
import { ProjectDetail } from './project-detail'

export const createProjectFixture = (
  overrides: Partial<Project> = {},
): Project => ({
  id: '0195a1b2-c3d4-7000-8000-000000000001',
  name: 'Podcast Season 1',
  description: 'Weekly interviews and transcripts.',
  folder_count: 0,
  file_count: 0,
  created_at: '2026-12-14T10:00:00Z',
  updated_at: '2026-12-15T12:30:00Z',
  ...overrides,
})

export const createFolderFixture = (
  overrides: Partial<Folder> = {},
): Folder => ({
  id: '0195a1b2-c3d4-7000-8000-100000000001',
  project_id: '0195a1b2-c3d4-7000-8000-000000000001',
  parent_id: null,
  name: 'Season 1',
  created_at: '2026-12-15T10:00:00Z',
  updated_at: '2026-12-15T10:00:00Z',
  ...overrides,
})

export const createNestedFolderChain = () => {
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

export const mockInMemoryFolderMove = (initialFolders: Folder[]) => {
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

export const openActiveFolderActionsMenu = (folderName: string) => {
  const buttons = screen.getAllByRole('button', {
    name: `Actions for ${folderName}`,
  })
  const trigger = buttons[buttons.length - 1]
  expect(trigger).toBeDefined()
  if (trigger !== undefined) {
    fireEvent.click(trigger)
  }
}

export const mockEmptyProjectFiles = () => {
  if (Object.getOwnPropertyDescriptor(httpClient, 'get') === undefined) {
    const originalGet = httpClient.get.bind(httpClient)
    vi.spyOn(httpClient, 'get').mockImplementation((path, options) => {
      if (/^\/projects\/[^/]+\/files$/.test(path)) {
        return Promise.resolve([])
      }
      return originalGet(path, options)
    })
  }
}

export const renderProjectDetail = (
  projectId = '0195a1b2-c3d4-7000-8000-000000000001',
  initialEntry?: string,
) => {
  for (const milestone of TOUR_MILESTONES) {
    markTourMilestoneSeen(milestone)
  }
  mockEmptyProjectFiles()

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
