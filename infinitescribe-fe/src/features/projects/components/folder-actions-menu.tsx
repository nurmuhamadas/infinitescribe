import type { ComponentProps } from 'react'
import {
  ArrowsLeftRightIcon,
  FolderPlusIcon,
  PencilSimpleIcon,
  TrashIcon,
} from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'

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
  const { t } = useTranslation()
  const { createFolder, renameFolder, moveFolder, deleteFolder } =
    useFolderActions()

  const items: ActionMenuItem[] = [
    {
      label: t('common.rename'),
      icon: <PencilSimpleIcon aria-hidden="true" />,
      onSelect: () => {
        renameFolder(folder)
      },
    },
    {
      label: t('common.move'),
      icon: <ArrowsLeftRightIcon aria-hidden="true" />,
      onSelect: () => {
        moveFolder(folder)
      },
    },
    ...(canNest
      ? [
          {
            label: t('folders.newFolder'),
            icon: <FolderPlusIcon aria-hidden="true" />,
            onSelect: () => {
              createFolder(folder)
            },
          },
        ]
      : []),
    {
      label: t('common.delete'),
      icon: <TrashIcon aria-hidden="true" />,
      variant: 'destructive',
      onSelect: () => {
        deleteFolder(folder)
      },
    },
  ]

  return (
    <ActionsMenu
      ariaLabel={t('common.actionsFor', { name: folder.name })}
      items={items}
      triggerVariant={triggerVariant}
      triggerSize={triggerSize}
      {...(triggerClassName !== undefined ? { triggerClassName } : {})}
    />
  )
}
