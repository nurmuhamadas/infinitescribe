import type { DragEvent } from 'react'

import {
  useDndInternal,
  type DragData,
  type DropVisualState,
} from './dnd-context-value'

export interface UseDroppableOptions<TData extends DragData = DragData> {
  id: string
  data: TData
  disabled?: boolean | undefined
}

export interface UseDroppableReturn {
  isOver: boolean
  canDrop: boolean
  dropState: DropVisualState
  attributes: {
    'data-drop-state': Exclude<DropVisualState, 'idle'> | undefined
  }
  listeners: {
    onDragOver: (event: DragEvent<HTMLElement>) => void
    onDragLeave: (event: DragEvent<HTMLElement>) => void
    onDrop: (event: DragEvent<HTMLElement>) => void
  }
}

export function useDroppable<TData extends DragData = DragData>({
  id,
  data,
  disabled = false,
}: UseDroppableOptions<TData>): UseDroppableReturn {
  const { getDropState, handleDragOver, handleDragLeave, handleDrop } =
    useDndInternal()
  const { isOver, canDrop, dropState } = getDropState(id, data, disabled)

  return {
    isOver,
    canDrop,
    dropState,
    attributes: {
      'data-drop-state': dropState !== 'idle' ? dropState : undefined,
    },
    listeners: {
      onDragOver: (event) => {
        handleDragOver(id, data, disabled, event)
      },
      onDragLeave: (event) => {
        handleDragLeave(id, event)
      },
      onDrop: (event) => {
        handleDrop(id, data, disabled, event)
      },
    },
  }
}
