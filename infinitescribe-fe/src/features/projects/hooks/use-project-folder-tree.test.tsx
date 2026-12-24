import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import * as fetchFoldersModule from '../api/fetch-folders'
import type { Folder } from '../types/folder'
import { useProjectFolderTree } from './use-project-folder-tree'

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
  }
}

const sampleFolder: Folder = {
  id: 'folder-1',
  project_id: 'project-1',
  parent_id: null,
  name: 'Season 1',
  created_at: '2026-12-15T12:00:00Z',
  updated_at: '2026-12-15T12:00:00Z',
}

describe('useProjectFolderTree', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('does not trigger a duplicate fetch when secondary subscribers mount', async () => {
    const fetchSpy = vi
      .spyOn(fetchFoldersModule, 'fetchFolders')
      .mockResolvedValue([sampleFolder])
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    const wrapper = createWrapper(queryClient)

    const primary = renderHook(
      () => useProjectFolderTree('project-1', null, { refetchOnMount: true }),
      { wrapper },
    )

    await waitFor(() => {
      expect(primary.result.current.folderTree).toHaveLength(1)
    })
    expect(fetchSpy).toHaveBeenCalledTimes(1)

    const secondary = renderHook(
      () => useProjectFolderTree('project-1', 'folder-1'),
      { wrapper },
    )

    expect(secondary.result.current.activeFolder?.id).toBe('folder-1')
    expect(fetchSpy).toHaveBeenCalledTimes(1)
  })

  it('does not auto-retry an errored query when a secondary subscriber mounts', async () => {
    const fetchSpy = vi
      .spyOn(fetchFoldersModule, 'fetchFolders')
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce([sampleFolder])
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
    const wrapper = createWrapper(queryClient)

    const primary = renderHook(
      () => useProjectFolderTree('project-1', null, { refetchOnMount: true }),
      { wrapper },
    )

    await waitFor(() => {
      expect(primary.result.current.isError).toBe(true)
    })
    expect(fetchSpy).toHaveBeenCalledTimes(1)

    const secondary = renderHook(() => useProjectFolderTree('project-1'), {
      wrapper,
    })

    expect(secondary.result.current.isError).toBe(true)
    expect(fetchSpy).toHaveBeenCalledTimes(1)
  })
})
