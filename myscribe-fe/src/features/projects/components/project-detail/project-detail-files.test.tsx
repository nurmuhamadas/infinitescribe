import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { ProjectFile } from '@/features/files'
import { ApiError, httpClient } from '@/lib/http-client'

import * as fetchFoldersModule from '../../api/fetch-folders'
import * as fetchProjectModule from '../../api/fetch-project'
import type { Folder } from '../../types/folder'
import {
  createFolderFixture,
  createNestedFolderChain,
  createProjectFixture,
  renderProjectDetail,
} from './project-detail-test-helpers'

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

const getSubtreeFolderIds = (
  rootId: string,
  folders: Folder[],
): Set<string> => {
  const result = new Set<string>([rootId])
  let added = true
  while (added) {
    added = false
    for (const folder of folders) {
      if (
        folder.parent_id !== null &&
        result.has(folder.parent_id) &&
        !result.has(folder.id)
      ) {
        result.add(folder.id)
        added = true
      }
    }
  }
  return result
}

const mockInMemoryFiles = (
  initialFiles: ProjectFile[],
  folders: Folder[] = [],
) => {
  let currentFiles = [...initialFiles]

  const getSpy = vi
    .spyOn(httpClient, 'get')
    .mockImplementation((path, options) => {
      if (!/^\/projects\/[^/]+\/files$/.test(path)) {
        return Promise.reject(new Error(`Unexpected GET ${path}`))
      }
      const params = options?.searchParams as
        { folder_id?: string; q?: string } | undefined
      const folderIdParam =
        typeof params?.folder_id === 'string' ? params.folder_id : null
      const queryParam =
        typeof params?.q === 'string' ? params.q.trim().toLowerCase() : ''

      if (queryParam !== '') {
        const allowedFolders =
          folderIdParam !== null
            ? getSubtreeFolderIds(folderIdParam, folders)
            : null
        const matching = currentFiles.filter((file) => {
          const inScope =
            allowedFolders === null ||
            (file.folder_id !== null && allowedFolders.has(file.folder_id))
          return inScope && file.name.toLowerCase().includes(queryParam)
        })
        return Promise.resolve(matching)
      }

      const inLocation = currentFiles.filter(
        (file) => file.folder_id === folderIdParam,
      )
      return Promise.resolve(inLocation)
    })

  const patchSpy = vi
    .spyOn(httpClient, 'patch')
    .mockImplementation((path, body) => {
      const match = /^\/projects\/[^/]+\/files\/([^/]+)$/.exec(path)
      const fileId = match?.[1]
      const target = currentFiles.find((file) => file.id === fileId)
      if (target === undefined) {
        return Promise.reject(
          new ApiError(new Response(null, { status: 404 }), {
            detail: 'File not found',
          }),
        )
      }
      const payload = body as { folder_id: string | null }
      const updated: ProjectFile = {
        ...target,
        folder_id: payload.folder_id,
        updated_at: '2026-12-18T12:00:00Z',
      }
      currentFiles = currentFiles.map((file) =>
        file.id === updated.id ? updated : file,
      )
      return Promise.resolve(updated)
    })

  return { getSpy, patchSpy }
}

describe('ProjectDetail — file move modal, drag-and-drop, and subtree search', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(fetchFoldersModule, 'fetchFolders').mockResolvedValue([])
  })

  it('moves a File via the Move File row menu modal to a deeply nested Folder and back to Project root', async () => {
    const project = createProjectFixture({ folder_count: 3, file_count: 1 })
    const { season1, episode1, rawTakes } = createNestedFolderChain()
    const file = createFileFixture({
      id: 'file-1',
      name: 'kickoff.mp3',
      folder_id: null,
    })

    vi.spyOn(fetchProjectModule, 'fetchProject').mockResolvedValue(project)
    vi.spyOn(fetchFoldersModule, 'fetchFolders').mockResolvedValue([
      rawTakes,
      episode1,
      season1,
    ])
    const { patchSpy } = mockInMemoryFiles(
      [file],
      [season1, episode1, rawTakes],
    )

    renderProjectDetail(project.id)

    // Open row menu on kickoff.mp3 and click Move File
    const actionsButton = await screen.findByRole('button', {
      name: 'Actions for kickoff.mp3',
    })
    fireEvent.click(actionsButton)
    fireEvent.click(await screen.findByRole('menuitem', { name: /move file/i }))

    const dialog = await screen.findByRole('dialog', { name: /move file/i })
    const radiogroup = within(dialog).getByRole('radiogroup', {
      name: /destination folder/i,
    })

    // Project root is disabled as current location; even depth-3 folder is enabled for Files
    const rootOption = within(radiogroup).getByRole('radio', {
      name: /project root/i,
    })
    expect(rootOption).toBeDisabled()
    expect(rootOption).toHaveTextContent(/current location/i)

    const rawTakesOption = within(radiogroup).getByRole('radio', {
      name: /raw takes/i,
    })
    expect(rawTakesOption).toBeEnabled()

    // Select Raw Takes and submit
    fireEvent.click(rawTakesOption)
    fireEvent.click(within(dialog).getByRole('button', { name: /^move$/i }))

    await waitFor(() => {
      expect(patchSpy).toHaveBeenCalledWith(
        `/projects/${project.id}/files/${file.id}`,
        { folder_id: rawTakes.id },
      )
    })
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
    // File disappears from root list
    expect(await screen.findByText(/no files yet/i)).toBeInTheDocument()

    // Navigate into Raw Takes and move the File back to Project root
    const aside = screen.getByRole('complementary', { name: /folders/i })
    fireEvent.click(within(aside).getByRole('button', { name: 'Raw Takes' }))

    const movedActionsButton = await screen.findByRole('button', {
      name: 'Actions for kickoff.mp3',
    })
    fireEvent.click(movedActionsButton)
    fireEvent.click(await screen.findByRole('menuitem', { name: /move file/i }))

    const secondDialog = await screen.findByRole('dialog', {
      name: /move file/i,
    })
    const secondRadiogroup = within(secondDialog).getByRole('radiogroup', {
      name: /destination folder/i,
    })
    expect(
      within(secondRadiogroup).getByRole('radio', { name: /raw takes/i }),
    ).toBeDisabled()
    fireEvent.click(
      within(secondRadiogroup).getByRole('radio', { name: /project root/i }),
    )
    fireEvent.click(
      within(secondDialog).getByRole('button', { name: /^move$/i }),
    )

    await waitFor(() => {
      expect(patchSpy).toHaveBeenLastCalledWith(
        `/projects/${project.id}/files/${file.id}`,
        { folder_id: null },
      )
    })
  })

  it('drags a File row onto a Folder in the right grid and onto a Folder in the left tree', async () => {
    const project = createProjectFixture({ folder_count: 2, file_count: 1 })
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
    const file = createFileFixture({
      id: 'file-drag',
      name: 'episode-raw.wav',
      folder_id: null,
    })

    vi.spyOn(fetchProjectModule, 'fetchProject').mockResolvedValue(project)
    vi.spyOn(fetchFoldersModule, 'fetchFolders').mockResolvedValue([
      archive,
      season1,
    ])
    const { patchSpy } = mockInMemoryFiles([file], [season1, archive])

    renderProjectDetail(project.id)

    // 1. Drag file row onto Season 1 card in the right Folder grid
    const fileCell = await screen.findByText('episode-raw.wav')
    const fileRow = fileCell.closest('tr')
    expect(fileRow).not.toBeNull()
    expect(fileRow).toHaveAttribute('draggable', 'true')

    const foldersRegion = screen.getByRole('region', {
      name: /^folders \(2\)$/i,
    })
    const season1Card = within(foldersRegion).getByRole('link', {
      name: /season 1/i,
    })

    if (fileRow !== null) {
      fireEvent.dragStart(fileRow)
      fireEvent.dragOver(season1Card)
      fireEvent.drop(season1Card)
      fireEvent.dragEnd(fileRow)
    }

    await waitFor(() => {
      expect(patchSpy).toHaveBeenCalledWith(
        `/projects/${project.id}/files/${file.id}`,
        { folder_id: season1.id },
      )
    })
    expect(await screen.findByText(/no files yet/i)).toBeInTheDocument()

    // 2. Navigate into Season 1 and drag the File onto Archive in the left Folder tree
    const aside = screen.getByRole('complementary', { name: /folders/i })
    fireEvent.click(within(aside).getByRole('button', { name: 'Season 1' }))

    const movedFileCell = await screen.findByText('episode-raw.wav')
    const movedFileRow = movedFileCell.closest('tr')
    expect(movedFileRow).not.toBeNull()

    const archiveTreeBtn = within(aside).getByRole('button', {
      name: 'Archive',
    })
    if (movedFileRow !== null) {
      fireEvent.dragStart(movedFileRow)
      fireEvent.dragOver(archiveTreeBtn)
      fireEvent.drop(archiveTreeBtn)
      fireEvent.dragEnd(movedFileRow)
    }

    await waitFor(() => {
      expect(patchSpy).toHaveBeenLastCalledWith(
        `/projects/${project.id}/files/${file.id}`,
        { folder_id: archive.id },
      )
    })
  })

  it('displays matching Files alongside matching Folders during subtree search and scopes to the active Folder', async () => {
    const project = createProjectFixture({ folder_count: 3, file_count: 3 })
    const { season1, episode1, rawTakes } = createNestedFolderChain()
    const notesFolder = createFolderFixture({
      id: 'f-notes',
      name: 'Interview Notes',
      parent_id: season1.id,
      created_at: '2026-12-15T13:00:00Z',
    })
    const rootFile = createFileFixture({
      id: 'file-root',
      name: 'root-interview.mp3',
      folder_id: null,
    })
    const deepFile = createFileFixture({
      id: 'file-deep',
      name: 'deep-interview.wav',
      folder_id: rawTakes.id,
    })
    const unrelatedFile = createFileFixture({
      id: 'file-music',
      name: 'intro-music.mp3',
      folder_id: episode1.id,
    })

    const allFolders = [notesFolder, rawTakes, episode1, season1]
    vi.spyOn(fetchProjectModule, 'fetchProject').mockResolvedValue(project)
    vi.spyOn(fetchFoldersModule, 'fetchFolders').mockResolvedValue(allFolders)
    mockInMemoryFiles([rootFile, deepFile, unrelatedFile], allFolders)

    renderProjectDetail(project.id)

    const searchInput = await screen.findByPlaceholderText(
      /search folders and files in podcast season 1/i,
    )

    // Search at Project root: shows both matching Folder ("Interview Notes") and matching Files
    fireEvent.change(searchInput, { target: { value: 'interview' } })

    const foldersRegion = await screen.findByRole('region', {
      name: /^folders \(1\)$/i,
    })
    expect(
      within(foldersRegion).getByText('Interview Notes'),
    ).toBeInTheDocument()

    const filesRegion = await screen.findByRole('region', {
      name: /^files \(2\)$/i,
    })
    expect(
      within(filesRegion).getByText('root-interview.mp3'),
    ).toBeInTheDocument()
    expect(
      within(filesRegion).getByText('deep-interview.wav'),
    ).toBeInTheDocument()
    // Relative folder path is shown for nested File
    expect(
      within(filesRegion).getByText('Season 1 / Episode 1 / Raw Takes'),
    ).toBeInTheDocument()
    expect(
      within(filesRegion).queryByText('intro-music.mp3'),
    ).not.toBeInTheDocument()

    // Search matching ONLY a file (0 folders match): hides Folders section, shows matching File
    fireEvent.change(searchInput, { target: { value: 'intro-music' } })
    const musicFilesRegion = await screen.findByRole('region', {
      name: /^files \(1\)$/i,
    })
    expect(
      within(musicFilesRegion).getByText('intro-music.mp3'),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('region', { name: /^folders/i }),
    ).not.toBeInTheDocument()

    // Navigate into Season 1 and search "interview": excludes root-interview.mp3, keeps deep-interview.wav
    const aside = screen.getByRole('complementary', { name: /folders/i })
    fireEvent.click(within(aside).getByRole('button', { name: 'Season 1' }))

    const seasonSearchInput = await screen.findByPlaceholderText(
      /search folders and files in season 1/i,
    )
    fireEvent.change(seasonSearchInput, { target: { value: 'interview' } })

    const scopedFilesRegion = await screen.findByRole('region', {
      name: /^files \(1\)$/i,
    })
    expect(
      within(scopedFilesRegion).getByText('deep-interview.wav'),
    ).toBeInTheDocument()
    expect(
      within(scopedFilesRegion).getByText('Episode 1 / Raw Takes'),
    ).toBeInTheDocument()
    expect(
      within(scopedFilesRegion).queryByText('root-interview.mp3'),
    ).not.toBeInTheDocument()
  })
})
