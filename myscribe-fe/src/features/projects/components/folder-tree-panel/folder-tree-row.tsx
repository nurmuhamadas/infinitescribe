import { CaretRightIcon, FolderSimpleIcon } from '@phosphor-icons/react'

import { cn } from '@/lib/utils'

import { MAX_FOLDER_DEPTH, type Folder } from '../../types/folder'
import { FolderActionsMenu } from '../folder-actions-menu'
import { FolderTreeItemButton } from './folder-tree-item-button'

interface FolderTreeRowProps {
  folder: Folder
  depth: number
  isActive: boolean
  hasChildren: boolean
  isExpanded: boolean
  childrenId?: string | undefined
  onToggle: () => void
  onSelect: () => void
  onCreateInFolder: (folder: Folder) => void
  onRenameFolder: (folder: Folder) => void
  onDeleteFolder: (folder: Folder) => void
}

export function FolderTreeRow({
  folder,
  depth,
  isActive,
  hasChildren,
  isExpanded,
  childrenId,
  onToggle,
  onSelect,
  onCreateInFolder,
  onRenameFolder,
  onDeleteFolder,
}: FolderTreeRowProps) {
  const canNest = depth < MAX_FOLDER_DEPTH

  return (
    <div className="group/row relative flex items-center gap-0.5">
      {hasChildren ? (
        <button
          type="button"
          aria-expanded={isExpanded}
          aria-controls={isExpanded ? childrenId : undefined}
          aria-label={
            isExpanded ? `Collapse ${folder.name}` : `Expand ${folder.name}`
          }
          onClick={onToggle}
          className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 hover:bg-accent/70 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
        >
          <CaretRightIcon
            weight="bold"
            aria-hidden="true"
            className={cn(
              'size-3 transition-transform duration-150',
              isExpanded && 'rotate-90',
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
        onClick={onSelect}
        className="flex-1"
      />

      <FolderActionsMenu
        folder={folder}
        canNest={canNest}
        triggerSize="icon-xs"
        triggerClassName="shrink-0 text-muted-foreground transition-opacity hover:text-foreground focus-visible:opacity-100 data-popup-open:opacity-100 sm:opacity-0 sm:group-hover/row:opacity-100"
        onRenameFolder={onRenameFolder}
        onCreateInFolder={onCreateInFolder}
        onDeleteFolder={onDeleteFolder}
      />
    </div>
  )
}
