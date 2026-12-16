import {
  DotsThreeIcon,
  FolderPlusIcon,
  FolderSimpleIcon,
  PencilSimpleIcon,
} from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

import { MAX_FOLDER_DEPTH, type Folder } from '../../types/folder'
import { FolderTreeItemButton } from './folder-tree-item-button'

interface FolderTreeRowProps {
  folder: Folder
  depth: number
  isActive: boolean
  onSelect: () => void
  onCreateInFolder: (folder: Folder) => void
  onRenameFolder: (folder: Folder) => void
}

export function FolderTreeRow({
  folder,
  depth,
  isActive,
  onSelect,
  onCreateInFolder,
  onRenameFolder,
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

      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label={`Actions for ${folder.name}`}
              className="shrink-0 text-muted-foreground transition-opacity hover:text-foreground focus-visible:opacity-100 data-popup-open:opacity-100 sm:opacity-0 sm:group-hover/row:opacity-100"
            />
          }
        >
          <DotsThreeIcon weight="bold" aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuGroup>
            <DropdownMenuItem
              onClick={() => {
                onRenameFolder(folder)
              }}
            >
              <PencilSimpleIcon aria-hidden="true" />
              Rename
            </DropdownMenuItem>
            {canNest ? (
              <DropdownMenuItem
                onClick={() => {
                  onCreateInFolder(folder)
                }}
              >
                <FolderPlusIcon aria-hidden="true" />
                New folder
              </DropdownMenuItem>
            ) : null}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
