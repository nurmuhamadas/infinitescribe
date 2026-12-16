import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { DeleteFolderDialog } from './delete-folder-dialog'

function CreateWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
  }
}

const projectId = '01950000-0000-7000-8000-000000000001'
const folderFixture = {
  id: '01950000-0000-7000-8000-000000000010',
  project_id: projectId,
  parent_id: null,
  name: 'Season 1',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
}

describe('DeleteFolderDialog', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('warns about permanent cascade deletion, sends DELETE, invalidates caches, and invokes onDeleted', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 204 }))

    const queryClient = new QueryClient()
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')
    const onOpenChange = vi.fn()
    const onDeleted = vi.fn()

    render(
      <DeleteFolderDialog
        projectId={projectId}
        open
        folder={folderFixture}
        onOpenChange={onOpenChange}
        onDeleted={onDeleted}
      />,
      { wrapper: CreateWrapper(queryClient) },
    )

    expect(screen.getByText(/Season 1/)).toBeInTheDocument()
    expect(
      screen.getByText(
        /All folders and files inside it will also be permanently deleted\./,
      ),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        `/api/v1/projects/${projectId}/folders/${folderFixture.id}`,
        expect.objectContaining({ method: 'DELETE' }),
      )
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: ['folders', projectId],
      })
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['projects'] })
      expect(onOpenChange).toHaveBeenCalledWith(false)
      expect(onDeleted).toHaveBeenCalledWith(folderFixture)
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
      <DeleteFolderDialog
        projectId={projectId}
        open
        folder={folderFixture}
        onOpenChange={onOpenChange}
        onDeleted={onDeleted}
      />,
      { wrapper: CreateWrapper(queryClient) },
    )

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))

    expect(
      await screen.findByText('Could not delete folder'),
    ).toBeInTheDocument()
    expect(onOpenChange).not.toHaveBeenCalledWith(false)
    expect(onDeleted).not.toHaveBeenCalled()
  })
})
