import {
  ArrowClockwiseIcon,
  DotsThreeIcon,
  FolderPlusIcon,
  FolderSimpleIcon,
  StackSimpleIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

import {
  MAX_FOLDER_DEPTH,
  type Folder,
  type FolderTreeNode,
} from '../types/folder'

interface FolderTreePanelProps {
  roots: FolderTreeNode[]
  activeFolderId: string | null
  isPending: boolean
  isError: boolean
  isFetching: boolean
  onSelectFolder: (folderId: string | null) => void
  onCreateInFolder: (folder: Folder) => void
  onRetry: () => void
}

interface FolderTreeBranchProps {
  nodes: FolderTreeNode[]
  activeFolderId: string | null
  onSelectFolder: (folderId: string | null) => void
  onCreateInFolder: (folder: Folder) => void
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

function FolderTreeRow({
  folder,
  depth,
  isActive,
  onSelect,
  onCreateInFolder,
}: {
  folder: Folder
  depth: number
  isActive: boolean
  onSelect: () => void
  onCreateInFolder: (folder: Folder) => void
}) {
  const canNest = depth < MAX_FOLDER_DEPTH

  return (
    <div className="group/row relative flex items-center gap-0.5">
      <button
        type="button"
        aria-current={isActive ? 'location' : undefined}
        onClick={onSelect}
        className={cn(
          'relative flex min-w-0 flex-1 items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none',
          isActive
            ? 'bg-primary/[0.08] font-medium text-primary before:absolute before:inset-y-1.5 before:left-0 before:w-0.5 before:rounded-full before:bg-primary'
            : 'text-foreground/85 hover:bg-accent/70 hover:text-foreground',
        )}
      >
        <FolderSimpleIcon
          weight={isActive ? 'duotone' : 'regular'}
          className={cn(
            'size-4 shrink-0',
            isActive ? 'text-primary' : 'text-muted-foreground',
          )}
          aria-hidden="true"
        />
        <span className="truncate">{folder.name}</span>
      </button>

      {canNest ? (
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
                  onCreateInFolder(folder)
                }}
              >
                <FolderPlusIcon aria-hidden="true" />
                New folder
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </div>
  )
}

function FolderTreeBranch({
  nodes,
  activeFolderId,
  onSelectFolder,
  onCreateInFolder,
}: FolderTreeBranchProps) {
  return (
    <ul className="flex flex-col gap-0.5">
      {nodes.map((node) => {
        const isActive = activeFolderId === node.folder.id
        return (
          <li key={node.folder.id} className="flex flex-col gap-0.5">
            <FolderTreeRow
              folder={node.folder}
              depth={node.depth}
              isActive={isActive}
              onSelect={() => {
                onSelectFolder(node.folder.id)
              }}
              onCreateInFolder={onCreateInFolder}
            />
            {node.children.length > 0 ? (
              <div className="ml-3.5 border-l border-border/80 pl-2.5">
                <FolderTreeBranch
                  nodes={node.children}
                  activeFolderId={activeFolderId}
                  onSelectFolder={onSelectFolder}
                  onCreateInFolder={onCreateInFolder}
                />
              </div>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}

export function FolderTreePanel({
  roots,
  activeFolderId,
  isPending,
  isError,
  isFetching,
  onSelectFolder,
  onCreateInFolder,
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
      <button
        type="button"
        aria-current={isRootActive ? 'location' : undefined}
        onClick={() => {
          onSelectFolder(null)
        }}
        className={cn(
          'relative flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none',
          isRootActive
            ? 'bg-primary/[0.08] font-medium text-primary before:absolute before:inset-y-1.5 before:left-0 before:w-0.5 before:rounded-full before:bg-primary'
            : 'text-foreground/85 hover:bg-accent/70 hover:text-foreground',
        )}
      >
        <StackSimpleIcon
          weight={isRootActive ? 'duotone' : 'regular'}
          className={cn(
            'size-4 shrink-0',
            isRootActive ? 'text-primary' : 'text-muted-foreground',
          )}
          aria-hidden="true"
        />
        <span className="truncate">Project root</span>
      </button>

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
            onSelectFolder={onSelectFolder}
            onCreateInFolder={onCreateInFolder}
          />
        </div>
      )}
    </nav>
  )
}
