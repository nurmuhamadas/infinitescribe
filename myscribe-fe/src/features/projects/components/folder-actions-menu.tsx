import type { ComponentProps } from 'react'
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
import type { Button } from '@/components/ui/button'

import { useFolderActions } from '../context/folder-actions-context'
import type { Folder } from '../types/folder'

interface FolderActionsMenuProps {
  folder: Folder
  canNest: boolean
  triggerVariant?: ComponentProps<typeof Button>['variant']
  triggerSize?: ComponentProps<typeof Button>['size']
  triggerClassName?: string
}

export function FolderActionsMenu({
  folder,
  canNest,
  triggerVariant = 'ghost',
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
      triggerVariant={triggerVariant}
      triggerSize={triggerSize}
      {...(triggerClassName !== undefined ? { triggerClassName } : {})}
    />
  )
}
