import { renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { useFolderActions } from './folder-actions-context'

describe('useFolderActions', () => {
  it('throws a descriptive error when called outside FolderActionsProvider', () => {
    const consoleErrorSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined)

    try {
      expect(() => renderHook(() => useFolderActions())).toThrow(
        'useFolderActions must be used within a FolderActionsProvider',
      )
    } finally {
      consoleErrorSpy.mockRestore()
    }
  })
})
