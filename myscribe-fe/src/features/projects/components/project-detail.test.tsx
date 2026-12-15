import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/lib/http-client'

import * as fetchProjectModule from '../api/fetch-project'
import type { Project } from '../types/project'
import { ProjectDetail } from './project-detail'

const createProjectFixture = (overrides: Partial<Project> = {}): Project => ({
  id: '0195a1b2-c3d4-7000-8000-000000000001',
  name: 'Podcast Season 1',
  description: 'Weekly interviews and transcripts.',
  folder_count: 0,
  item_count: 0,
  created_at: '2026-12-14T10:00:00Z',
  updated_at: '2026-12-15T12:30:00Z',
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
})
