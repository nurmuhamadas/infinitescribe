import {
  ArrowClockwiseIcon,
  StackSimpleIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

import type { Folder, FolderTreeNode } from '../../types/folder'
import { FolderTreeBranch } from './folder-tree-branch'
import { FolderTreeItemButton } from './folder-tree-item-button'

interface FolderTreePanelProps {
  roots: FolderTreeNode[]
  activeFolderId: string | null
  collapsedFolderIds: ReadonlySet<string>
  isPending: boolean
  isError: boolean
  isFetching: boolean
  onToggleFolder: (folderId: string) => void
  onSelectFolder: (folderId: string | null) => void
  onCreateInFolder: (folder: Folder) => void
  onRenameFolder: (folder: Folder) => void
  onMoveFolder: (folder: Folder) => void
  onDeleteFolder: (folder: Folder) => void
  onRetry: () => void
}

function FolderTreeLoading() {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-2 py-1">
      <span className="sr-only">Loading folders…</span>
      <Skeleton className="h-8 w-full rounded-md" aria-hidden="true" />
      <Skeleton className="h-8 w-5/6 rounded-md" aria-hidden="true" />
      <Skeleton className="h-8 w-4/6 rounded-md" aria-hidden="true" />
    </div>
  )
}

export function FolderTreePanel({
  roots,
  activeFolderId,
  collapsedFolderIds,
  isPending,
  isError,
  isFetching,
  onToggleFolder,
  onSelectFolder,
  onCreateInFolder,
  onRenameFolder,
  onMoveFolder,
  onDeleteFolder,
  onRetry,
}: FolderTreePanelProps) {
  if (isPending) {
    return <FolderTreeLoading />
  }

  if (isError) {
    return (
      <div
        role="alert"
        className="flex flex-col gap-2.5 rounded-lg border border-destructive/25 bg-destructive/[0.04] p-3"
      >
        <div className="flex items-start gap-2 text-xs text-destructive">
          <WarningCircleIcon
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <p className="leading-relaxed">Could not load folders.</p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="xs"
          disabled={isFetching}
          onClick={onRetry}
          className="self-start"
        >
          <ArrowClockwiseIcon data-icon="inline-start" aria-hidden="true" />
          Retry
        </Button>
      </div>
    )
  }

  const isRootActive = activeFolderId === null

  return (
    <nav aria-label="Folder tree" className="flex flex-col gap-2">
      <FolderTreeItemButton
        icon={StackSimpleIcon}
        label="Project root"
        isActive={isRootActive}
        onClick={() => {
          onSelectFolder(null)
        }}
        className="w-full"
      />

      {roots.length === 0 ? (
        <div className="border-t border-border/70 pt-3">
          <p className="text-sm text-muted-foreground italic">No folders yet</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Create a folder to organize recordings in this project.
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
            onCreateInFolder={onCreateInFolder}
            onRenameFolder={onRenameFolder}
            onMoveFolder={onMoveFolder}
            onDeleteFolder={onDeleteFolder}
          />
        </div>
      )}
    </nav>
  )
}
