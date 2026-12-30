import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiError, httpClient } from '@/lib/http-client'
import { LOCALE_STORAGE_KEY } from '@/lib/i18n'
import { LocaleProvider } from '@/providers'

import type { DashboardSummary } from '../../types/dashboard'
import { DashboardSection } from './dashboard-section'

function renderDashboard() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <LocaleProvider>
        <MemoryRouter>
          <DashboardSection />
        </MemoryRouter>
      </LocaleProvider>
    </QueryClientProvider>,
  )
}

function createDashboardFixture(
  overrides: Partial<DashboardSummary> = {},
): DashboardSummary {
  return {
    completed_duration_seconds: 51_900, // 14.416... hrs = 14h 25m
    completed_file_count: 12,
    project_count: 4,
    recent_files: [
      {
        id: 'file-1',
        project_id: 'project-1',
        project_name: 'Customer Interviews',
        name: 'Q4 Interview.mp3',
        duration_seconds: 860,
        status: 'completed',
        created_at: '2026-12-01T10:30:00Z',
      },
      {
        id: 'file-2',
        project_id: 'project-2',
        project_name: 'Podcast Episodes',
        name: 'Episode 12.wav',
        duration_seconds: 2535,
        status: 'processing',
        created_at: '2026-12-01T09:15:00Z',
      },
    ],
    ...overrides,
  }
}

describe('DashboardSection', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders completed transcription hours, counts, and recent files', async () => {
    vi.spyOn(httpClient, 'get').mockResolvedValue(createDashboardFixture())

    renderDashboard()

    expect(
      screen.getByRole('heading', { level: 1, name: 'Overview' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /open projects/i }),
    ).toHaveAttribute('href', '/projects')

    expect(await screen.findByText('14.4')).toBeInTheDocument()
    expect(screen.getByText('hrs')).toBeInTheDocument()
    expect(screen.getByText('14h 25m')).toBeInTheDocument()
    expect(screen.getByText('12')).toBeInTheDocument()
    expect(screen.getByText('4')).toBeInTheDocument()

    const fileLink = screen.getByRole('link', { name: 'Q4 Interview.mp3' })
    expect(fileLink).toHaveAttribute('href', '/projects/project-1/files/file-1')

    const projectLink = screen.getByRole('link', {
      name: 'Customer Interviews',
    })
    expect(projectLink).toHaveAttribute('href', '/projects/project-1')

    expect(screen.getByText('14:20')).toBeInTheDocument()
    expect(screen.getByText('Completed')).toBeInTheDocument()
    expect(screen.getByText('Processing')).toBeInTheDocument()
  })

  it('keeps stats visible with zeros and shows an empty state when there are no files', async () => {
    vi.spyOn(httpClient, 'get').mockResolvedValue(
      createDashboardFixture({
        completed_duration_seconds: 0,
        completed_file_count: 0,
        project_count: 0,
        recent_files: [],
      }),
    )

    renderDashboard()

    expect(await screen.findByText('0.0')).toBeInTheDocument()
    expect(screen.queryByText(/0m/)).not.toBeInTheDocument()
    expect(screen.getByText('No files yet')).toBeInTheDocument()
    expect(
      screen.getAllByRole('link', { name: /open projects/i }).length,
    ).toBeGreaterThanOrEqual(1)
  })

  it('shows sub-hour breakdown accurately for short completed recordings', async () => {
    vi.spyOn(httpClient, 'get').mockResolvedValue(
      createDashboardFixture({
        completed_duration_seconds: 720, // 0.2 hrs = 12m
        completed_file_count: 1,
        project_count: 1,
      }),
    )

    renderDashboard()

    expect(await screen.findByText('0.2')).toBeInTheDocument()
    expect(screen.getByText('12m')).toBeInTheDocument()
  })

  it('renders an error state and retries when the dashboard request fails', async () => {
    const getSpy = vi
      .spyOn(httpClient, 'get')
      .mockRejectedValueOnce(
        new ApiError(new Response(null, { status: 500 }), {
          detail: 'Internal error',
        }),
      )
      .mockResolvedValueOnce(createDashboardFixture())

    renderDashboard()

    expect(
      await screen.findByText("Couldn't load dashboard"),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByText('14.4')).toBeInTheDocument()
    expect(getSpy).toHaveBeenCalledTimes(2)
  })

  it('navigates to file detail when clicking a recent file row and preserves project link clicks', async () => {
    vi.spyOn(httpClient, 'get').mockResolvedValue(createDashboardFixture())

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })

    const { unmount } = render(
      <QueryClientProvider client={queryClient}>
        <LocaleProvider>
          <MemoryRouter initialEntries={['/']}>
            <Routes>
              <Route path="/" element={<DashboardSection />} />
              <Route
                path="/projects/:projectId"
                element={<div>Project Detail Route</div>}
              />
              <Route
                path="/projects/:projectId/files/:fileId"
                element={<div>File Detail Route</div>}
              />
            </Routes>
          </MemoryRouter>
        </LocaleProvider>
      </QueryClientProvider>,
    )

    const statusBadge = await screen.findByText('Completed')
    fireEvent.click(statusBadge)
    expect(await screen.findByText('File Detail Route')).toBeInTheDocument()

    unmount()

    render(
      <QueryClientProvider client={queryClient}>
        <LocaleProvider>
          <MemoryRouter initialEntries={['/']}>
            <Routes>
              <Route path="/" element={<DashboardSection />} />
              <Route
                path="/projects/:projectId"
                element={<div>Project Detail Route</div>}
              />
              <Route
                path="/projects/:projectId/files/:fileId"
                element={<div>File Detail Route</div>}
              />
            </Routes>
          </MemoryRouter>
        </LocaleProvider>
      </QueryClientProvider>,
    )

    const projectLink = await screen.findByRole('link', {
      name: 'Customer Interviews',
    })
    fireEvent.click(projectLink)
    expect(await screen.findByText('Project Detail Route')).toBeInTheDocument()
  })

  it('renders localized Indonesian dashboard copy and number formatting', async () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, 'id')
    vi.spyOn(httpClient, 'get').mockResolvedValue(createDashboardFixture())

    renderDashboard()

    expect(
      screen.getByRole('heading', { level: 1, name: 'Ringkasan' }),
    ).toBeInTheDocument()
    expect(await screen.findByText('14,4')).toBeInTheDocument()
    expect(screen.getByText('jam')).toBeInTheDocument()
    expect(screen.getByText('14 j 25 mnt')).toBeInTheDocument()
    expect(screen.getByText('File selesai')).toBeInTheDocument()
    expect(screen.getAllByText('Proyek').length).toBe(2)
    expect(screen.getByText('File terbaru')).toBeInTheDocument()
    expect(screen.getByText('Selesai')).toBeInTheDocument()
    expect(screen.getByText('Diproses')).toBeInTheDocument()
  })
})
