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

import { useFolderActions } from '../context/folder-actions-context'
import type { Folder } from '../types/folder'

interface FolderActionsMenuProps {
  folder: Folder
  canNest: boolean
  triggerSize: 'icon-xs' | 'icon-sm'
  triggerClassName: string
}

export function FolderActionsMenu({
  folder,
  canNest,
  triggerSize,
  triggerClassName,
}: FolderActionsMenuProps) {
  const { createFolder, renameFolder, moveFolder, deleteFolder } =
    useFolderActions()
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
              renameFolder(folder)
            }}
          >
            <PencilSimpleIcon aria-hidden="true" />
            Rename
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => {
              moveFolder(folder)
            }}
          >
            <ArrowsLeftRightIcon aria-hidden="true" />
            Move
          </DropdownMenuItem>
          {canNest ? (
            <DropdownMenuItem
              onClick={() => {
                createFolder(folder)
              }}
            >
              <FolderPlusIcon aria-hidden="true" />
              New folder
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem
            variant="destructive"
            onClick={() => {
              deleteFolder(folder)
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
