import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'

import { ProjectCard } from './project-card'

describe('ProjectCard', () => {
  it('links to the project detail route', () => {
    render(
      <MemoryRouter>
        <ul>
          <ProjectCard
            project={{
              id: '0195a1b2-c3d4-7000-8000-000000000001',
              name: 'Podcast Season 1',
              description: null,
              folder_count: 0,
              item_count: 0,
              created_at: '2026-12-14T10:00:00Z',
              updated_at: '2026-12-14T10:00:00Z',
            }}
          />
        </ul>
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('link', { name: /podcast season 1/i }),
    ).toHaveAttribute('href', '/projects/0195a1b2-c3d4-7000-8000-000000000001')
  })
})
