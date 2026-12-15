import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { CreateProjectDialog } from './create-project-dialog'

function CreateWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
  }
}

describe('CreateProjectDialog', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('shows field-level validation errors without submitting', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const queryClient = new QueryClient()

    render(<CreateProjectDialog open onOpenChange={vi.fn()} />, {
      wrapper: CreateWrapper(queryClient),
    })

    fireEvent.click(screen.getByRole('button', { name: 'Create project' }))

    expect(
      await screen.findByText('Project name is required.'),
    ).toBeInTheDocument()
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('disables submission while pending and closes + invalidates on success', async () => {
    let resolveFetch!: (value: Response) => void
    const fetchPromise = new Promise<Response>((resolve) => {
      resolveFetch = resolve
    })
    vi.spyOn(globalThis, 'fetch').mockReturnValue(fetchPromise)

    const queryClient = new QueryClient()
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')
    const onOpenChange = vi.fn()

    render(<CreateProjectDialog open onOpenChange={onOpenChange} />, {
      wrapper: CreateWrapper(queryClient),
    })

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: '  Alpha  ' },
    })
    fireEvent.change(screen.getByLabelText(/Description/), {
      target: { value: '   ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Create project' }))

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Creating…' })).toBeDisabled()
    })

    resolveFetch(
      new Response(
        JSON.stringify({
          id: '01950000-0000-7000-8000-000000000001',
          name: 'Alpha',
          description: null,
          folder_count: 0,
          file_count: 0,
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-01T00:00:00Z',
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } },
      ),
    )

    await waitFor(() => {
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['projects'] })
      expect(onOpenChange).toHaveBeenCalledWith(false)
    })
  })

  it('shows an alert when the request fails and keeps the dialog open', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ detail: 'Server error' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }),
    )

    const queryClient = new QueryClient()
    const onOpenChange = vi.fn()

    render(<CreateProjectDialog open onOpenChange={onOpenChange} />, {
      wrapper: CreateWrapper(queryClient),
    })

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Alpha' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Create project' }))

    expect(
      await screen.findByText('Could not create project'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Something went wrong on our end. Try again in a moment.',
      ),
    ).toBeInTheDocument()
    expect(onOpenChange).not.toHaveBeenCalledWith(false)
  })

  it('pre-fills fields in edit mode, sends PATCH, updates detail cache, and invalidates queries', async () => {
    const project = {
      id: '01950000-0000-7000-8000-000000000001',
      name: 'Alpha',
      description: 'Original description',
      folder_count: 0,
      file_count: 0,
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    }
    const updatedProject = {
      ...project,
      name: 'Beta',
      description: null,
      updated_at: '2026-01-02T00:00:00Z',
    }
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(updatedProject), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )

    const queryClient = new QueryClient()
    const setQueryDataSpy = vi.spyOn(queryClient, 'setQueryData')
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')
    const onOpenChange = vi.fn()

    render(
      <CreateProjectDialog
        open
        project={project}
        onOpenChange={onOpenChange}
      />,
      { wrapper: CreateWrapper(queryClient) },
    )

    expect(screen.getByLabelText('Name')).toHaveValue('Alpha')
    expect(screen.getByLabelText(/Description/)).toHaveValue(
      'Original description',
    )

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: '  Beta  ' },
    })
    fireEvent.change(screen.getByLabelText(/Description/), {
      target: { value: '   ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        `/api/v1/projects/${project.id}`,
        expect.objectContaining({
          method: 'PATCH',
          body: JSON.stringify({ name: 'Beta', description: null }),
        }),
      )
      expect(setQueryDataSpy).toHaveBeenCalledWith(
        ['projects', project.id],
        updatedProject,
      )
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['projects'] })
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: ['projects', project.id],
      })
      expect(onOpenChange).toHaveBeenCalledWith(false)
    })
  })

  it('closes on the first submit in edit mode even when the project prop updates during cache invalidation', async () => {
    const initialProject = {
      id: '01950000-0000-7000-8000-000000000001',
      name: 'Alpha',
      description: 'Original description',
      folder_count: 0,
      file_count: 0,
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    }
    const updatedProject = {
      ...initialProject,
      name: 'Beta',
      updated_at: '2026-01-02T00:00:00Z',
    }
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(updatedProject), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )

    const queryClient = new QueryClient()
    const onOpenChange = vi.fn()
    const Wrapper = CreateWrapper(queryClient)

    const { rerender } = render(
      <Wrapper>
        <CreateProjectDialog
          open
          project={initialProject}
          onOpenChange={onOpenChange}
        />
      </Wrapper>,
    )

    // Simulate setQueryData updating the parent's `project` prop while
    // invalidateQueries is still awaiting.
    vi.spyOn(queryClient, 'setQueryData').mockImplementation(() => {
      rerender(
        <Wrapper>
          <CreateProjectDialog
            open
            project={updatedProject}
            onOpenChange={onOpenChange}
          />
        </Wrapper>,
      )
      return updatedProject
    })

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Beta' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => {
      expect(onOpenChange).toHaveBeenCalledWith(false)
    })
  })
})
