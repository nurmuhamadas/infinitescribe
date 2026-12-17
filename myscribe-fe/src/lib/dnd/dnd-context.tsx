import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type ReactNode,
} from 'react'

import {
  DndInternalContext,
  type ActiveItem,
  type CanDropFn,
  type DndContextValue,
  type DragData,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type DropVisualState,
  type OverTarget,
} from './dnd-context-value'

export interface DndContextProps<
  TActive extends DragData = DragData,
  TOver extends DragData = DragData,
> {
  canDrop?: CanDropFn<TActive, TOver> | undefined
  onDragStart?: ((event: DragStartEvent<TActive>) => void) | undefined
  onDragOver?: ((event: DragOverEvent<TActive, TOver>) => void) | undefined
  onDragEnd?: ((event: DragEndEvent<TActive, TOver>) => void) | undefined
  onDragCancel?: (() => void) | undefined
  children: ReactNode
}

// jsdom synthetic drag events may omit dataTransfer despite React's non-null type
const getDataTransfer = (
  event: DragEvent<HTMLElement>,
): DataTransfer | undefined =>
  (event as { dataTransfer?: DataTransfer }).dataTransfer

export function DndContext<
  TActive extends DragData = DragData,
  TOver extends DragData = DragData,
>({
  canDrop,
  onDragStart,
  onDragOver,
  onDragEnd,
  onDragCancel,
  children,
}: DndContextProps<TActive, TOver>) {
  const [active, setActive] = useState<ActiveItem | null>(null)
  const [overId, setOverId] = useState<string | null>(null)
  const activeRef = useRef<ActiveItem | null>(null)
  const didDropRef = useRef(false)

  const evaluateCanDrop = useCallback(
    (
      activeItem: ActiveItem,
      targetId: string,
      data: DragData,
      disabled: boolean,
    ): boolean => {
      if (disabled) {
        return false
      }
      if (canDrop === undefined) {
        return true
      }
      return canDrop(activeItem as ActiveItem<TActive>, {
        id: targetId,
        data: data as TOver,
      })
    },
    [canDrop],
  )

  const startDrag = useCallback(
    (item: ActiveItem, event: DragEvent<HTMLElement>) => {
      didDropRef.current = false
      activeRef.current = item
      setActive(item)
      setOverId(null)

      const dataTransfer = getDataTransfer(event)
      if (dataTransfer !== undefined) {
        dataTransfer.effectAllowed = 'move'
        dataTransfer.setData('text/plain', item.id)
      }

      onDragStart?.({ active: item as ActiveItem<TActive> })
    },
    [onDragStart],
  )

  const endDrag = useCallback(() => {
    const wasDropped = didDropRef.current
    didDropRef.current = false
    activeRef.current = null
    setActive(null)
    setOverId(null)

    if (!wasDropped) {
      onDragCancel?.()
    }
  }, [onDragCancel])

  const getDropState = useCallback(
    (
      targetId: string,
      data: DragData,
      disabled = false,
    ): { isOver: boolean; canDrop: boolean; dropState: DropVisualState } => {
      if (active === null) {
        return { isOver: false, canDrop: false, dropState: 'idle' }
      }
      const isOver = overId === targetId
      const valid = evaluateCanDrop(active, targetId, data, disabled)
      if (valid) {
        return {
          isOver,
          canDrop: true,
          dropState: isOver ? 'valid-over' : 'valid',
        }
      }
      return {
        isOver,
        canDrop: false,
        dropState: isOver ? 'invalid-over' : 'invalid',
      }
    },
    [active, evaluateCanDrop, overId],
  )

  const handleDragOver = useCallback(
    (
      targetId: string,
      data: DragData,
      disabled: boolean,
      event: DragEvent<HTMLElement>,
    ) => {
      const activeItem = activeRef.current
      if (activeItem === null) {
        return
      }
      event.stopPropagation()

      const isValid = evaluateCanDrop(activeItem, targetId, data, disabled)
      const dataTransfer = getDataTransfer(event)
      if (isValid) {
        event.preventDefault()
        if (dataTransfer !== undefined) {
          dataTransfer.dropEffect = 'move'
        }
      } else if (dataTransfer !== undefined) {
        dataTransfer.dropEffect = 'none'
      }

      setOverId((prev) => {
        if (prev !== targetId) {
          onDragOver?.({
            active: activeItem as ActiveItem<TActive>,
            over: { id: targetId, data: data as TOver, isValid },
          })
        }
        return targetId
      })
    },
    [evaluateCanDrop, onDragOver],
  )

  const handleDragLeave = useCallback(
    (targetId: string, event: DragEvent<HTMLElement>) => {
      const related = event.relatedTarget as Node | null
      if (related !== null && event.currentTarget.contains(related)) {
        return
      }
      setOverId((prev) => {
        if (prev !== targetId) {
          return prev
        }
        const activeItem = activeRef.current
        if (activeItem !== null) {
          onDragOver?.({
            active: activeItem as ActiveItem<TActive>,
            over: null,
          })
        }
        return null
      })
    },
    [onDragOver],
  )

  const handleDrop = useCallback(
    (
      targetId: string,
      data: DragData,
      disabled: boolean,
      event: DragEvent<HTMLElement>,
    ) => {
      event.preventDefault()
      event.stopPropagation()

      const activeItem = activeRef.current
      didDropRef.current = true
      activeRef.current = null
      setActive(null)
      setOverId(null)

      if (activeItem === null) {
        return
      }

      const isValid = evaluateCanDrop(activeItem, targetId, data, disabled)
      const over: OverTarget<TOver> = {
        id: targetId,
        data: data as TOver,
        isValid,
      }

      onDragEnd?.({
        active: activeItem as ActiveItem<TActive>,
        over,
      })
    },
    [evaluateCanDrop, onDragEnd],
  )

  const value = useMemo<DndContextValue>(
    () => ({
      active,
      overId,
      startDrag,
      endDrag,
      getDropState,
      handleDragOver,
      handleDragLeave,
      handleDrop,
    }),
    [
      active,
      overId,
      startDrag,
      endDrag,
      getDropState,
      handleDragOver,
      handleDragLeave,
      handleDrop,
    ],
  )

  return <DndInternalContext value={value}>{children}</DndInternalContext>
}
