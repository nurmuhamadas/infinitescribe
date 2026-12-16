import { FolderSimpleIcon } from '@phosphor-icons/react'

import { MAX_FOLDER_DEPTH, type Folder } from '../../types/folder'
import { FolderActionsMenu } from '../folder-actions-menu'
import { FolderTreeItemButton } from './folder-tree-item-button'

interface FolderTreeRowProps {
  folder: Folder
  depth: number
  isActive: boolean
  onSelect: () => void
  onCreateInFolder: (folder: Folder) => void
  onRenameFolder: (folder: Folder) => void
  onDeleteFolder: (folder: Folder) => void
}

export function FolderTreeRow({
  folder,
  depth,
  isActive,
  onSelect,
  onCreateInFolder,
  onRenameFolder,
  onDeleteFolder,
}: FolderTreeRowProps) {
  const canNest = depth < MAX_FOLDER_DEPTH

  return (
    <div className="group/row relative flex items-center gap-0.5">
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
