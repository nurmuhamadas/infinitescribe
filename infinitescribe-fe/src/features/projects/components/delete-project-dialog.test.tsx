import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { DeleteProjectDialog } from './delete-project-dialog'

function CreateWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
  }
}

const projectFixture = {
  id: '01950000-0000-7000-8000-000000000001',
  name: 'Podcast Season 1',
  description: null,
  folder_count: 0,
  file_count: 0,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
}

describe('DeleteProjectDialog', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('names the project, sends DELETE, invalidates caches, and invokes onDeleted', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 204 }))

    const queryClient = new QueryClient()
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')
    const onOpenChange = vi.fn()
    const onDeleted = vi.fn()

    render(
      <DeleteProjectDialog
        open
        project={projectFixture}
        onOpenChange={onOpenChange}
        onDeleted={onDeleted}
      />,
      { wrapper: CreateWrapper(queryClient) },
    )

    expect(screen.getByText(/Podcast Season 1/)).toBeInTheDocument()
    expect(
      screen.getByText(
        /All folders and files inside it will also be permanently deleted\./,
      ),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        `/api/v1/projects/${projectFixture.id}`,
        expect.objectContaining({ method: 'DELETE' }),
      )
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['projects'] })
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: ['projects', projectFixture.id],
      })
      expect(onOpenChange).toHaveBeenCalledWith(false)
      expect(onDeleted).toHaveBeenCalledTimes(1)
    })
  })

  it('shows an error alert when deletion fails and keeps the dialog open', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ detail: 'Server error' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }),
    )

    const queryClient = new QueryClient()
    const onOpenChange = vi.fn()
    const onDeleted = vi.fn()

    render(
      <DeleteProjectDialog
        open
        project={projectFixture}
        onOpenChange={onOpenChange}
        onDeleted={onDeleted}
      />,
      { wrapper: CreateWrapper(queryClient) },
    )

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))

    expect(
      await screen.findByText('Could not delete project'),
    ).toBeInTheDocument()
    expect(onOpenChange).not.toHaveBeenCalledWith(false)
    expect(onDeleted).not.toHaveBeenCalled()
  })
})
