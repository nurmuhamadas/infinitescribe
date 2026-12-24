import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/lib/http-client'

import * as createFolderModule from '../../api/create-folder'
import * as fetchFoldersModule from '../../api/fetch-folders'
import * as fetchProjectModule from '../../api/fetch-project'
import {
  createFolderFixture,
  createNestedFolderChain,
  createProjectFixture,
  renderProjectDetail,
} from './project-detail-test-helpers'

describe('ProjectDetail — navigation, tree, and search', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(fetchFoldersModule, 'fetchFolders').mockResolvedValue([])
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
      await screen.findByRole('heading', {
        name: /no matching folders or files/i,
      }),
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
})
