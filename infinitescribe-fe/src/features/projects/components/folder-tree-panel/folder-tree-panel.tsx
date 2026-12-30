import { useId } from 'react'
import {
  ArrowClockwiseIcon,
  StackSimpleIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { getDropTargetClassName, useDroppable } from '@/lib/dnd'
import { cn } from '@/lib/utils'

import type { FolderDropData } from '../../context/folder-drag-context'
import { useProjectFolderTree } from '../../hooks/use-project-folder-tree'
import { FolderTreeBranch } from './folder-tree-branch'
import { FolderTreeItemButton } from './folder-tree-item-button'

interface FolderTreePanelProps {
  projectId: string
  activeFolderId: string | null
  collapsedFolderIds: ReadonlySet<string>
  onToggleFolder: (folderId: string) => void
  onSelectFolder: (folderId: string | null) => void
}

function FolderTreeLoading() {
  const { t } = useTranslation()

  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-2 py-1">
      <span className="sr-only">{t('folders.loading')}</span>
      <Skeleton className="h-8 w-full rounded-md" aria-hidden="true" />
      <Skeleton className="h-8 w-5/6 rounded-md" aria-hidden="true" />
      <Skeleton className="h-8 w-4/6 rounded-md" aria-hidden="true" />
    </div>
  )
}

export function FolderTreePanel({
  projectId,
  activeFolderId,
  collapsedFolderIds,
  onToggleFolder,
  onSelectFolder,
}: FolderTreePanelProps) {
  const { t } = useTranslation()
  const treeId = useId()
  const rootDroppable = useDroppable<FolderDropData>({
    id: `${treeId}-root`,
    data: { targetParentId: null, targetDepth: 0 },
  })
  const {
    folderTree: roots,
    isPending,
    isError,
    isFetching,
    refetch,
  } = useProjectFolderTree(projectId)
  if (isPending) {
    return <FolderTreeLoading />
  }

  if (isError) {
    return (
      <div
        role="alert"
        className="flex flex-col gap-2.5 rounded-lg border border-destructive/25 bg-destructive/4 p-3"
      >
        <div className="flex items-start gap-2 text-xs text-destructive">
          <WarningCircleIcon
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <p className="leading-relaxed">{t('folders.loadError')}</p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="xs"
          disabled={isFetching}
          onClick={() => {
            void refetch()
          }}
          className="self-start"
        >
          <ArrowClockwiseIcon data-icon="inline-start" aria-hidden="true" />
          {t('common.retry')}
        </Button>
      </div>
    )
  }

  const isRootActive = activeFolderId === null

  return (
    <nav
      aria-label={t('folders.treeAriaLabel')}
      className="flex flex-col gap-2"
    >
      <FolderTreeItemButton
        icon={StackSimpleIcon}
        label={t('folders.projectRoot')}
        isActive={isRootActive}
        {...rootDroppable.attributes}
        {...rootDroppable.listeners}
        onClick={() => {
          onSelectFolder(null)
        }}
        className={cn(
          'w-full',
          getDropTargetClassName(rootDroppable.dropState),
        )}
      />

      {roots.length === 0 ? (
        <div className="border-t border-border/70 pt-3">
          <p className="text-sm text-muted-foreground italic">
            {t('folders.empty.title')}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {t('folders.empty.description')}
          </p>
        </div>
      ) : (
        <div className="border-t border-border/70 pt-2">
          <FolderTreeBranch
            nodes={roots}
            activeFolderId={activeFolderId}
            collapsedFolderIds={collapsedFolderIds}
            onToggleFolder={onToggleFolder}
            onSelectFolder={onSelectFolder}
          />
        </div>
      )}
    </nav>
  )
}
