import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ProjectsSection } from './projects-section'

function RenderWithQueryClient(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>,
  )
}

describe('ProjectsSection', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('opens the create project dialog from both the header and empty state actions', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({ items: [], next_cursor: null, prev_cursor: null }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    )

    RenderWithQueryClient(<ProjectsSection />)

    await screen.findByText('No projects yet')

    const buttons = screen.getAllByRole('button', {
      name: 'Create project',
    })
    expect(buttons).toHaveLength(2)

    const [headerButton, emptyButton] = buttons
    if (headerButton === undefined || emptyButton === undefined) {
      throw new Error('Expected header and empty state Create project buttons')
    }

    fireEvent.click(headerButton)
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    fireEvent.click(emptyButton)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })
})
