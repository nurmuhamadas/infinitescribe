import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'

import { ProjectCard } from './project-card'

const projectFixture = {
  id: '0195a1b2-c3d4-7000-8000-000000000001',
  name: 'Podcast Season 1',
  description: null,
  folder_count: 0,
  item_count: 0,
  created_at: '2026-12-14T10:00:00Z',
  updated_at: '2026-12-14T10:00:00Z',
}

describe('ProjectCard', () => {
  it('links to the project detail route', () => {
    render(
      <MemoryRouter>
        <ul>
          <ProjectCard project={projectFixture} />
        </ul>
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('link', { name: /podcast season 1/i }),
    ).toHaveAttribute('href', '/projects/0195a1b2-c3d4-7000-8000-000000000001')
  })

  it('shows a menu with Edit and Delete actions', async () => {
    const onEdit = vi.fn()
    const onDelete = vi.fn()

    render(
      <MemoryRouter>
        <ul>
          <ProjectCard
            project={projectFixture}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        </ul>
      </MemoryRouter>,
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
})
