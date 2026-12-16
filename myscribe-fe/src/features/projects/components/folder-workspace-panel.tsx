import {
  ArrowClockwiseIcon,
  CaretRightIcon,
  FolderSimpleDashedIcon,
  FolderSimpleIcon,
  PlusIcon,
  StackSimpleIcon,
  WarningCircleIcon,
  WaveformIcon,
} from '@phosphor-icons/react'
import { Link } from 'react-router'

import { AppState } from '@/components/app-state'
import { Button, buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

import type { Folder, FolderTreeNode } from '../types/folder'
import { formatFolderDate, getFolderPath } from '../utils/folder-tree'
import { FolderCard } from './folder-card'

interface FolderWorkspacePanelProps {
  projectId: string
  activeFolder: Folder | null
  ancestors: Folder[]
  childFolders: FolderTreeNode[]
  canCreateFolder: boolean
  isPending: boolean
  isError: boolean
  isFetching: boolean
  isFolderNotFound: boolean
  onCreateFolder: () => void
  onCreateInFolder: (folder: Folder) => void
  onRetry: () => void
}

export function FolderWorkspacePanel({
  projectId,
  activeFolder,
  ancestors,
  childFolders,
  canCreateFolder,
  isPending,
  isError,
  isFetching,
  isFolderNotFound,
  onCreateFolder,
  onCreateInFolder,
  onRetry,
}: FolderWorkspacePanelProps) {
  const projectRootHref = getFolderPath(projectId)

  if (isPending) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-w-0 flex-col gap-6"
      >
        <span className="sr-only">Loading folder…</span>
        <Skeleton className="h-4 w-48" aria-hidden="true" />
        <div
          className="grid grid-cols-1 gap-3.5 sm:grid-cols-2"
          aria-hidden="true"
        >
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <AppState
        role="alert"
        icon={<WarningCircleIcon weight="duotone" />}
        title="Could not load folder"
        description="Something went wrong while loading folders for this project."
        primaryAction={
          <Button
            type="button"
            variant="outline"
            disabled={isFetching}
            onClick={onRetry}
          >
            <ArrowClockwiseIcon data-icon="inline-start" aria-hidden="true" />
            Retry
          </Button>
        }
        secondaryAction={
          <Link
            to={projectRootHref}
            className={buttonVariants({ variant: 'ghost' })}
          >
            Back to project root
          </Link>
        }
      />
    )
  }

  if (isFolderNotFound) {
    return (
      <AppState
        icon={<FolderSimpleDashedIcon weight="duotone" />}
        title="Folder not found"
        description="This folder doesn’t exist in this project or may have been deleted."
        primaryAction={
          <Link
            to={projectRootHref}
            className={buttonVariants({ variant: 'outline' })}
          >
            Back to project root
          </Link>
        }
      />
    )
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-col gap-3">
        <nav
          aria-label="Folder path"
          className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
        >
          {activeFolder === null ? (
            <span
              aria-current="page"
              className="inline-flex items-center gap-1.5 font-medium text-foreground"
            >
              <StackSimpleIcon
                weight="duotone"
                className="size-3.5 text-primary"
                aria-hidden="true"
              />
              Project root
            </span>
          ) : (
            <>
              <Link
                to={projectRootHref}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-sm transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
              >
                <StackSimpleIcon className="size-3.5" aria-hidden="true" />
                Project root
              </Link>
              {ancestors.map((ancestor, index) => {
                const isCurrent = index === ancestors.length - 1
                return (
                  <span
                    key={ancestor.id}
                    className="inline-flex min-w-0 items-center gap-1.5"
                  >
                    <CaretRightIcon
                      className="size-3 shrink-0 text-muted-foreground/60"
                      aria-hidden="true"
                    />
                    {isCurrent ? (
                      <span
                        aria-current="page"
                        className="truncate font-medium text-foreground"
                      >
                        {ancestor.name}
                      </span>
                    ) : (
                      <Link
                        to={getFolderPath(projectId, ancestor.id)}
                        className="truncate rounded-sm transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
                      >
                        {ancestor.name}
                      </Link>
                    )}
                  </span>
                )
              })}
            </>
          )}
        </nav>

        {activeFolder !== null ? (
          <div className="flex items-start gap-3 border-b border-border/80 pb-4">
            <span
              className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg border border-primary/15 bg-primary/[0.07] text-primary"
              aria-hidden="true"
            >
              <FolderSimpleIcon weight="duotone" className="size-4.5" />
            </span>
            <div className="flex min-w-0 flex-col gap-1">
              <h2 className="truncate font-heading text-xl font-semibold tracking-tight text-foreground">
                {activeFolder.name}
              </h2>
              <p className="text-xs text-muted-foreground tabular-nums">
                Updated {formatFolderDate(activeFolder.updated_at)}
              </p>
            </div>
          </div>
        ) : null}
      </div>

      {canCreateFolder ? (
        <section
          aria-labelledby="workspace-folders-heading"
          className="flex flex-col gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h2
              id="workspace-folders-heading"
              className="font-heading text-sm font-semibold tracking-tight text-foreground"
            >
              Folders{' '}
              <span className="font-normal text-muted-foreground tabular-nums">
                ({childFolders.length})
              </span>
            </h2>
            <Button type="button" size="sm" onClick={onCreateFolder}>
              <PlusIcon data-icon="inline-start" aria-hidden="true" />
              New folder
            </Button>
          </div>
          {childFolders.length > 0 ? (
            <ul className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {childFolders.map((node) => (
                <FolderCard
                  key={node.folder.id}
                  projectId={projectId}
                  node={node}
                  onCreateInFolder={onCreateInFolder}
                />
              ))}
            </ul>
          ) : (
            <AppState
              icon={<FolderSimpleIcon weight="duotone" />}
              title={
                activeFolder !== null
                  ? `No folders in ${activeFolder.name}`
                  : 'No folders yet'
              }
              description={
                activeFolder !== null
                  ? 'Create a folder to organize recordings inside this folder.'
                  : 'Create a folder to organize recordings in this project.'
              }
              className="border-dashed bg-muted/25 py-10"
            />
          )}
        </section>
      ) : null}

      <section
        aria-labelledby="workspace-files-heading"
        className="flex flex-col gap-3"
      >
        <div className="flex items-center justify-between gap-2">
          <h2
            id="workspace-files-heading"
            className="font-heading text-sm font-semibold tracking-tight text-foreground"
          >
            Files{' '}
            <span className="font-normal text-muted-foreground tabular-nums">
              (0)
            </span>
          </h2>
        </div>
        <AppState
          icon={<WaveformIcon weight="duotone" />}
          title={
            activeFolder !== null
              ? `No files in ${activeFolder.name}`
              : 'No files yet'
          }
          description={
            activeFolder !== null
              ? 'Audio and video files added to this folder will appear here for transcription.'
              : 'Audio and video files added to this project will appear here for transcription.'
          }
          className="border-dashed bg-muted/25 py-12"
        />
      </section>
    </div>
  )
}
