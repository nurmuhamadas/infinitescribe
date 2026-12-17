import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { ActionsMenu } from './actions-menu'

describe('ActionsMenu', () => {
  it('opens the menu from the three-dots trigger and invokes onSelect', async () => {
    const onEdit = vi.fn()
    const onDelete = vi.fn()

    render(
      <ActionsMenu
        ariaLabel="Actions for Podcast"
        items={[
          { label: 'Edit', onSelect: onEdit },
          { label: 'Delete', variant: 'destructive', onSelect: onDelete },
        ]}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Actions for Podcast' }))

    const editItem = await screen.findByRole('menuitem', { name: 'Edit' })
    const deleteItem = screen.getByRole('menuitem', { name: 'Delete' })
    expect(deleteItem).toHaveAttribute('data-variant', 'destructive')

    fireEvent.click(editItem)
    expect(onEdit).toHaveBeenCalledTimes(1)
    expect(onDelete).not.toHaveBeenCalled()
  })

  it('does not invoke onSelect for disabled items', async () => {
    const onMove = vi.fn()

    render(
      <ActionsMenu
        ariaLabel="Actions for Folder"
        items={[{ label: 'Move', disabled: true, onSelect: onMove }]}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Actions for Folder' }))

    const moveItem = await screen.findByRole('menuitem', { name: 'Move' })
    expect(moveItem).toHaveAttribute('aria-disabled', 'true')

    fireEvent.click(moveItem)
    expect(onMove).not.toHaveBeenCalled()
  })

  it('supports custom trigger variant, size, and children', () => {
    render(
      <ActionsMenu
        ariaLabel="More options"
        triggerVariant="outline"
        triggerSize="icon"
        items={[{ label: 'Edit', onSelect: vi.fn() }]}
      >
        <span data-testid="custom-trigger-icon">Custom</span>
      </ActionsMenu>,
    )

    const trigger = screen.getByRole('button', { name: 'More options' })
    expect(trigger).toHaveClass('border-border', 'size-9')
    expect(screen.getByTestId('custom-trigger-icon')).toBeInTheDocument()
  })
})
