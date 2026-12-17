import {
  ArrowsLeftRightIcon,
  FolderPlusIcon,
  PencilSimpleIcon,
  TrashIcon,
} from '@phosphor-icons/react'

import {
  ActionsMenu,
  type ActionMenuItem,
} from '@/components/common/actions-menu'

import { useFolderActions } from '../context/folder-actions-context'
import type { Folder } from '../types/folder'

interface FolderActionsMenuProps {
  folder: Folder
  canNest: boolean
  triggerSize?: 'icon-xs' | 'icon-sm'
  triggerClassName?: string
}

export function FolderActionsMenu({
  folder,
  canNest,
  triggerSize = 'icon-sm',
  triggerClassName,
}: FolderActionsMenuProps) {
  const { createFolder, renameFolder, moveFolder, deleteFolder } =
    useFolderActions()

  const items: ActionMenuItem[] = [
    {
      label: 'Rename',
      icon: <PencilSimpleIcon aria-hidden="true" />,
      onSelect: () => {
        renameFolder(folder)
      },
    },
    {
      label: 'Move',
      icon: <ArrowsLeftRightIcon aria-hidden="true" />,
      onSelect: () => {
        moveFolder(folder)
      },
    },
    ...(canNest
      ? [
          {
            label: 'New folder',
            icon: <FolderPlusIcon aria-hidden="true" />,
            onSelect: () => {
              createFolder(folder)
            },
          },
        ]
      : []),
    {
      label: 'Delete',
      icon: <TrashIcon aria-hidden="true" />,
      variant: 'destructive',
      onSelect: () => {
        deleteFolder(folder)
      },
    },
  ]

  return (
    <ActionsMenu
      ariaLabel={`Actions for ${folder.name}`}
      items={items}
      triggerSize={triggerSize}
      {...(triggerClassName !== undefined ? { triggerClassName } : {})}
    />
  )
}
