import type { DragEvent } from 'react'

import { useDndInternal, type DragData } from './dnd-context-value'

export interface UseDraggableOptions<TData extends DragData = DragData> {
  id: string
  data: TData
  disabled?: boolean | undefined
}

export interface UseDraggableReturn {
  isDragging: boolean
  attributes: {
    draggable: boolean
    'data-dragging': 'true' | undefined
  }
  listeners: {
    onDragStart: (event: DragEvent<HTMLElement>) => void
    onDragEnd: () => void
  }
}

export function useDraggable<TData extends DragData = DragData>({
  id,
  data,
  disabled = false,
}: UseDraggableOptions<TData>): UseDraggableReturn {
  const { active, startDrag, endDrag } = useDndInternal()
  const isDragging = active?.id === id

  return {
    isDragging,
    attributes: {
      draggable: !disabled,
      'data-dragging': isDragging ? 'true' : undefined,
    },
    listeners: {
      onDragStart: (event) => {
        if (disabled) {
          event.preventDefault()
          return
        }
        startDrag({ id, data }, event)
      },
      onDragEnd: endDrag,
    },
  }
}
