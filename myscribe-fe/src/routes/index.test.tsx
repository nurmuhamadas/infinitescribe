import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'

import { routes } from './index'

describe('routes', () => {
  it('renders NotFound inside AppLayout for unknown routes', () => {
    const memoryRouter = createMemoryRouter(routes, {
      initialEntries: ['/unknown-route'],
    })

    render(<RouterProvider router={memoryRouter} />)

    expect(screen.getByText('MyScribe')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Page not found' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /back to projects/i }),
    ).toHaveAttribute('href', '/projects')
  })
})
