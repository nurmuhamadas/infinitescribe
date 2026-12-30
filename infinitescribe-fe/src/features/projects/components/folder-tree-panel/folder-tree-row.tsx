import { useId } from 'react'
import { CaretRightIcon, FolderSimpleIcon } from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'

import { getDropTargetClassName, useDraggable, useDroppable } from '@/lib/dnd'
import { cn } from '@/lib/utils'

import {
  useFolderDrag,
  type FolderDragData,
  type FolderDropData,
} from '../../context/folder-drag-context'
import { MAX_FOLDER_DEPTH, type Folder } from '../../types/folder'
import { FolderActionsMenu } from '../folder-actions-menu'
import { FolderTreeItemButton } from './folder-tree-item-button'

interface FolderRowExpansion {
  isExpanded: boolean
  controlsId: string
  onToggle: () => void
}

interface FolderTreeRowProps {
  folder: Folder
  depth: number
  isActive: boolean
  expansion?: FolderRowExpansion | undefined
  onSelect: () => void
}

export function FolderTreeRow({
  folder,
  depth,
  isActive,
  expansion,
  onSelect,
}: FolderTreeRowProps) {
  const { t } = useTranslation()
  const canNest = depth < MAX_FOLDER_DEPTH
  const rowId = useId()
  const { isPendingMove } = useFolderDrag()
  const draggable = useDraggable<FolderDragData>({
    id: folder.id,
    data: { type: 'folder', folder },
    disabled: isPendingMove,
  })
  const droppable = useDroppable<FolderDropData>({
    id: `${rowId}-${folder.id}`,
    data: { targetParentId: folder.id, targetDepth: depth },
  })

  return (
    <div className="group/row relative flex items-center gap-0.5">
      {expansion !== undefined ? (
        <button
          type="button"
          aria-expanded={expansion.isExpanded}
          aria-controls={
            expansion.isExpanded ? expansion.controlsId : undefined
          }
          aria-label={
            expansion.isExpanded
              ? t('folders.collapse', { name: folder.name })
              : t('folders.expand', { name: folder.name })
          }
          onClick={expansion.onToggle}
          className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 hover:bg-accent/70 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
        >
          <CaretRightIcon
            weight="bold"
            aria-hidden="true"
            className={cn(
              'size-3 transition-transform duration-150',
              expansion.isExpanded && 'rotate-90',
            )}
          />
        </button>
      ) : (
        <span className="size-6 shrink-0" aria-hidden="true" />
      )}

      <FolderTreeItemButton
        icon={FolderSimpleIcon}
        label={folder.name}
        isActive={isActive}
        {...draggable.attributes}
        {...draggable.listeners}
        {...(!draggable.isDragging ? droppable.attributes : {})}
        {...droppable.listeners}
        onClick={onSelect}
        className={cn(
          'flex-1',
          draggable.isDragging
            ? 'opacity-50'
            : getDropTargetClassName(droppable.dropState),
        )}
      />

      <FolderActionsMenu
        folder={folder}
        canNest={canNest}
        triggerSize="icon-xs"
        triggerClassName="shrink-0 text-muted-foreground transition-opacity hover:text-foreground focus-visible:opacity-100 data-popup-open:opacity-100 sm:opacity-0 sm:group-hover/row:opacity-100"
      />
    </div>
  )
}
