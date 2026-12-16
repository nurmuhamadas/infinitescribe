import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { ConfirmDialog } from './confirm-dialog'

describe('ConfirmDialog', () => {
  it('renders title, description, and invokes onConfirm on confirm click', () => {
    const onOpenChange = vi.fn()
    const onConfirm = vi.fn()

    render(
      <ConfirmDialog
        open
        onOpenChange={onOpenChange}
        title="Delete project"
        description="Are you sure you want to delete this project?"
        confirmLabel="Delete"
        pendingLabel="Deleting…"
        variant="destructive"
        onConfirm={onConfirm}
      />,
    )

    expect(screen.getByText('Delete project')).toBeInTheDocument()
    expect(
      screen.getByText('Are you sure you want to delete this project?'),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(onConfirm).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('disables actions, shows pendingLabel, and blocks closing while pending', () => {
    const onOpenChange = vi.fn()

    render(
      <ConfirmDialog
        open
        onOpenChange={onOpenChange}
        title="Delete project"
        description="Confirm?"
        confirmLabel="Delete"
        pendingLabel="Deleting…"
        isPending
        onConfirm={vi.fn()}
      />,
    )

    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Deleting…' })).toBeDisabled()

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onOpenChange).not.toHaveBeenCalledWith(false)
  })

  it('renders an inline error alert when errorMessage is provided', () => {
    render(
      <ConfirmDialog
        open
        onOpenChange={vi.fn()}
        title="Delete project"
        description="Confirm?"
        confirmLabel="Delete"
        errorTitle="Could not delete project"
        errorMessage="Server unavailable."
        onConfirm={vi.fn()}
      />,
    )

    expect(screen.getByText('Could not delete project')).toBeInTheDocument()
    expect(screen.getByText('Server unavailable.')).toBeInTheDocument()
  })
})
