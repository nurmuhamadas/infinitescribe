import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/lib/http-client'

import * as fetchFoldersModule from '../../api/fetch-folders'
import * as fetchProjectModule from '../../api/fetch-project'
import * as updateFolderModule from '../../api/update-folder'
import type { Folder } from '../../types/folder'
import {
  createFolderFixture,
  createNestedFolderChain,
  createProjectFixture,
  mockInMemoryFolderMove,
  openActiveFolderActionsMenu,
  renderProjectDetail,
} from './project-detail-test-helpers'

describe('ProjectDetail — folder move and drag-and-drop', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(fetchFoldersModule, 'fetchFolders').mockResolvedValue([])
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

  it('moves a folder to another folder and back to project root, refreshing tree, breadcrumbs, and project contents', async () => {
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
