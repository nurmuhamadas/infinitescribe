import type { SubmitEvent } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { FormDialog } from './form-dialog'

describe('FormDialog', () => {
  it('renders header, optional beforeForm, form children, and submits', () => {
    const onOpenChange = vi.fn()
    const onSubmit = vi.fn((event: SubmitEvent<HTMLFormElement>) => {
      event.preventDefault()
    })

    render(
      <FormDialog
        open
        onOpenChange={onOpenChange}
        title="New folder"
        description="Create a folder."
        beforeForm={<div>Creating in Project root</div>}
        submitLabel="Create folder"
        pendingLabel="Creating…"
        onSubmit={onSubmit}
      >
        <input aria-label="Name" />
      </FormDialog>,
    )

    expect(screen.getByText('New folder')).toBeInTheDocument()
    expect(screen.getByText('Create a folder.')).toBeInTheDocument()
    expect(screen.getByText('Creating in Project root')).toBeInTheDocument()

    const form = screen
      .getByRole('button', { name: 'Create folder' })
      .closest('form')
    expect(form).not.toBeNull()
    if (form !== null) {
      fireEvent.submit(form)
    }
    expect(onSubmit).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('disables actions, hides close button, and blocks closing while pending', () => {
    const onOpenChange = vi.fn()

    render(
      <FormDialog
        open
        onOpenChange={onOpenChange}
        title="New folder"
        description="Create a folder."
        submitLabel="Create folder"
        pendingLabel="Creating…"
        isPending
        onSubmit={vi.fn()}
      >
        <input aria-label="Name" />
      </FormDialog>,
    )

    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Creating…' })).toBeDisabled()
    expect(
      screen.queryByRole('button', { name: 'Close' }),
    ).not.toBeInTheDocument()

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onOpenChange).not.toHaveBeenCalledWith(false)
  })

  it('disables submit when submitDisabled is true and renders error alert', () => {
    render(
      <FormDialog
        open
        onOpenChange={vi.fn()}
        title="Move folder"
        description="Pick a destination."
        submitLabel="Move here"
        submitDisabled
        errorTitle="Could not move folder"
        errorMessage="Destination is invalid."
        onSubmit={vi.fn()}
      >
        <div>Picker</div>
      </FormDialog>,
    )

    expect(screen.getByRole('button', { name: 'Move here' })).toBeDisabled()
    expect(screen.getByText('Could not move folder')).toBeInTheDocument()
    expect(screen.getByText('Destination is invalid.')).toBeInTheDocument()
  })
})
