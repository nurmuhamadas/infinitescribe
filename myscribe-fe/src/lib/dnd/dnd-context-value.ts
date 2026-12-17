import { createContext, use, type DragEvent } from 'react'

export type DragData = Record<string, unknown>

export interface ActiveItem<TData = DragData> {
  id: string
  data: TData
}

export interface OverTarget<TData = DragData> {
  id: string
  data: TData
  isValid: boolean
}

export interface DragStartEvent<TActive = DragData> {
  active: ActiveItem<TActive>
}

export interface DragOverEvent<TActive = DragData, TOver = DragData> {
  active: ActiveItem<TActive>
  over: OverTarget<TOver> | null
}

export interface DragEndEvent<TActive = DragData, TOver = DragData> {
  active: ActiveItem<TActive>
  over: OverTarget<TOver> | null
}

export type CanDropFn<TActive = DragData, TOver = DragData> = (
  active: ActiveItem<TActive>,
  over: { id: string; data: TOver },
) => boolean

export type DropVisualState =
  'idle' | 'valid' | 'valid-over' | 'invalid' | 'invalid-over'

export interface DndContextValue {
  active: ActiveItem | null
  overId: string | null
  startDrag: (item: ActiveItem, event: DragEvent<HTMLElement>) => void
  endDrag: () => void
  getDropState: (
    targetId: string,
    data: DragData,
    disabled?: boolean,
  ) => { isOver: boolean; canDrop: boolean; dropState: DropVisualState }
  handleDragOver: (
    targetId: string,
    data: DragData,
    disabled: boolean,
    event: DragEvent<HTMLElement>,
  ) => void
  handleDragLeave: (targetId: string, event: DragEvent<HTMLElement>) => void
  handleDrop: (
    targetId: string,
    data: DragData,
    disabled: boolean,
    event: DragEvent<HTMLElement>,
  ) => void
}

export const DndInternalContext = createContext<DndContextValue | null>(null)

export function useDndInternal(): DndContextValue {
  const context = use(DndInternalContext)
  if (context === null) {
    throw new Error(
      'useDraggable and useDroppable must be used within a DndContext',
    )
  }
  return context
}

export function getDropTargetClassName(state: DropVisualState): string {
  switch (state) {
    case 'valid':
      return 'ring-1 ring-primary/30'
    case 'valid-over':
      return 'ring-2 ring-primary bg-primary/[0.09]'
    case 'invalid':
      return 'opacity-60'
    case 'invalid-over':
      return 'opacity-60 ring-1 ring-destructive/45 bg-destructive/[0.05] cursor-not-allowed'
    case 'idle':
      return ''
  }
}
