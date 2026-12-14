import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'

import { NotFound } from './not-found'

describe('NotFound', () => {
  it('renders title, description, and a default link to /projects', () => {
    render(
      <MemoryRouter>
        <NotFound
          title="Page not found"
          description="The page you requested could not be found."
        />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', { name: 'Page not found' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('The page you requested could not be found.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /back to projects/i }),
    ).toHaveAttribute('href', '/projects')
  })

  it('renders custom actions instead of the default link when provided', () => {
    render(
      <MemoryRouter>
        <NotFound
          title="Project not found"
          description="It may have been deleted."
          actions={<button type="button">Create project</button>}
        />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('button', { name: 'Create project' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: /back to projects/i }),
    ).not.toBeInTheDocument()
  })
})
