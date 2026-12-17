import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/lib/http-client'

import * as createFolderModule from '../../api/create-folder'
import * as deleteFolderModule from '../../api/delete-folder'
import * as fetchFoldersModule from '../../api/fetch-folders'
import * as fetchProjectModule from '../../api/fetch-project'
import * as updateFolderModule from '../../api/update-folder'
import {
  createFolderFixture,
  createProjectFixture,
  openActiveFolderActionsMenu,
  renderProjectDetail,
} from './project-detail-test-helpers'

describe('ProjectDetail — folder CRUD', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(fetchFoldersModule, 'fetchFolders').mockResolvedValue([])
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
})
