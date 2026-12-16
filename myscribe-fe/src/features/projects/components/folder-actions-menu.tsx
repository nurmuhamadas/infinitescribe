import {
  ArrowsLeftRightIcon,
  DotsThreeIcon,
  FolderPlusIcon,
  PencilSimpleIcon,
  TrashIcon,
} from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

import type { Folder } from '../types/folder'

interface FolderActionsMenuProps {
  folder: Folder
  canNest: boolean
  triggerSize: 'icon-xs' | 'icon-sm'
  triggerClassName: string
  onRenameFolder: (folder: Folder) => void
  onMoveFolder: (folder: Folder) => void
  onCreateInFolder: (folder: Folder) => void
  onDeleteFolder: (folder: Folder) => void
}

export function FolderActionsMenu({
  folder,
  canNest,
  triggerSize,
  triggerClassName,
  onRenameFolder,
  onMoveFolder,
  onCreateInFolder,
  onDeleteFolder,
}: FolderActionsMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size={triggerSize}
            aria-label={`Actions for ${folder.name}`}
            className={triggerClassName}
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
          <DropdownMenuItem
            onClick={() => {
              onMoveFolder(folder)
            }}
          >
            <ArrowsLeftRightIcon aria-hidden="true" />
            Move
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
          <DropdownMenuItem
            variant="destructive"
            onClick={() => {
              onDeleteFolder(folder)
            }}
          >
            <TrashIcon aria-hidden="true" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
