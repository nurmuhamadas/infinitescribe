import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'

import { LocaleProvider } from '@/providers'

import { ProjectCard } from './project-card'

const projectFixture = {
  id: '0195a1b2-c3d4-7000-8000-000000000001',
  name: 'Podcast Season 1',
  description: null,
  folder_count: 0,
  file_count: 0,
  created_at: '2026-12-14T10:00:00Z',
  updated_at: '2026-12-14T10:00:00Z',
}

describe('ProjectCard', () => {
  it('links to the project detail route', () => {
    render(
      <LocaleProvider>
        <MemoryRouter>
          <ul>
            <ProjectCard project={projectFixture} />
          </ul>
        </MemoryRouter>
      </LocaleProvider>,
    )

    expect(
      screen.getByRole('link', { name: /podcast season 1/i }),
    ).toHaveAttribute('href', '/projects/0195a1b2-c3d4-7000-8000-000000000001')
  })

  it('shows a menu with Edit and Delete actions', async () => {
    const onEdit = vi.fn()
    const onDelete = vi.fn()

    render(
      <LocaleProvider>
        <MemoryRouter>
          <ul>
            <ProjectCard
              project={projectFixture}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          </ul>
        </MemoryRouter>
      </LocaleProvider>,
    )

    fireEvent.click(
      screen.getByRole('button', { name: 'Actions for Podcast Season 1' }),
    )
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Edit' }))
    expect(onEdit).toHaveBeenCalledWith(projectFixture)

    fireEvent.click(
      screen.getByRole('button', { name: 'Actions for Podcast Season 1' }),
    )
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Delete' }))
    expect(onDelete).toHaveBeenCalledWith(projectFixture)
  })

  it('formats counts according to the active Display Language', () => {
    window.localStorage.setItem('infinitescribe-locale', 'id')
    render(
      <LocaleProvider>
        <MemoryRouter>
          <ul>
            <ProjectCard
              project={{
                ...projectFixture,
                folder_count: 1234,
                file_count: 1,
              }}
            />
          </ul>
        </MemoryRouter>
      </LocaleProvider>,
    )

    expect(screen.getByText('1.234 Folder')).toBeInTheDocument()
    expect(screen.getByText('1 File')).toBeInTheDocument()
    expect(screen.getByText('Tidak ada deskripsi')).toBeInTheDocument()
  })
})
