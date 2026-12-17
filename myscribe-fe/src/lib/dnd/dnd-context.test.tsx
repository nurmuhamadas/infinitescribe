import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { DndContext, useDraggable, useDroppable } from './index'

interface TestDragData {
  kind: 'file' | 'folder'
  [key: string]: unknown
}

interface TestDropData {
  accepts: 'file' | 'folder' | 'all'
  [key: string]: unknown
}

function DraggableBox({
  id,
  data,
  disabled = false,
  label,
}: {
  id: string
  data: TestDragData
  disabled?: boolean
  label: string
}) {
  const { attributes, listeners } = useDraggable({ id, data, disabled })
  return (
    <button type="button" {...attributes} {...listeners}>
      {label}
    </button>
  )
}

function DroppableBox({
  id,
  data,
  disabled = false,
  label,
}: {
  id: string
  data: TestDropData
  disabled?: boolean
  label: string
}) {
  const { attributes, listeners } = useDroppable({ id, data, disabled })
  return (
    <div data-testid={id} {...attributes} {...listeners}>
      {label}
    </div>
  )
}

describe('DndContext', () => {
  it('tracks drag lifecycle, evaluates canDrop, and fires onDragEnd with over validity', () => {
    const onDragStart = vi.fn()
    const onDragEnd = vi.fn()

    render(
      <DndContext<TestDragData, TestDropData>
        canDrop={(active, over) =>
          over.data.accepts === 'all' || over.data.accepts === active.data.kind
        }
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
      >
        <DraggableBox
          id="drag-file"
          data={{ kind: 'file' }}
          label="Recording.mp3"
        />
        <DroppableBox
          id="drop-all"
          data={{ accepts: 'all' }}
          label="Project root"
        />
        <DroppableBox
          id="drop-folder-only"
          data={{ accepts: 'folder' }}
          label="Folders only"
        />
      </DndContext>,
    )

    const source = screen.getByRole('button', { name: 'Recording.mp3' })
    const validTarget = screen.getByTestId('drop-all')
    const invalidTarget = screen.getByTestId('drop-folder-only')

    fireEvent.dragStart(source)
    expect(source).toHaveAttribute('data-dragging', 'true')
    expect(validTarget).toHaveAttribute('data-drop-state', 'valid')
    expect(invalidTarget).toHaveAttribute('data-drop-state', 'invalid')
    expect(onDragStart).toHaveBeenCalledWith({
      active: { id: 'drag-file', data: { kind: 'file' } },
    })

    fireEvent.dragOver(validTarget)
    expect(validTarget).toHaveAttribute('data-drop-state', 'valid-over')

    fireEvent.dragLeave(validTarget)
    expect(validTarget).toHaveAttribute('data-drop-state', 'valid')

    fireEvent.dragOver(invalidTarget)
    expect(invalidTarget).toHaveAttribute('data-drop-state', 'invalid-over')

    fireEvent.drop(invalidTarget)
    expect(onDragEnd).toHaveBeenCalledWith({
      active: { id: 'drag-file', data: { kind: 'file' } },
      over: {
        id: 'drop-folder-only',
        data: { accepts: 'folder' },
        isValid: false,
      },
    })
    expect(source).not.toHaveAttribute('data-dragging')
    expect(validTarget).not.toHaveAttribute('data-drop-state')
  })

  it('calls onDragCancel when drag ends without a drop and respects disabled', () => {
    const onDragStart = vi.fn()
    const onDragCancel = vi.fn()

    render(
      <DndContext<TestDragData, TestDropData>
        onDragStart={onDragStart}
        onDragCancel={onDragCancel}
      >
        <DraggableBox
          id="drag-disabled"
          data={{ kind: 'folder' }}
          disabled
          label="Locked"
        />
        <DraggableBox
          id="drag-enabled"
          data={{ kind: 'folder' }}
          label="Season 1"
        />
      </DndContext>,
    )

    const disabledBtn = screen.getByRole('button', { name: 'Locked' })
    expect(disabledBtn).toHaveAttribute('draggable', 'false')
    fireEvent.dragStart(disabledBtn)
    expect(onDragStart).not.toHaveBeenCalled()

    const enabledBtn = screen.getByRole('button', { name: 'Season 1' })
    fireEvent.dragStart(enabledBtn)
    fireEvent.dragEnd(enabledBtn)
    expect(onDragCancel).toHaveBeenCalledTimes(1)
  })
})
