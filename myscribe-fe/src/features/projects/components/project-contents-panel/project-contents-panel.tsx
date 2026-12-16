import {
  ArrowClockwiseIcon,
  FolderSimpleDashedIcon,
  FolderSimpleIcon,
  PencilSimpleIcon,
  TrashIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react'
import { Link } from 'react-router'

import { AppState } from '@/components/app-state'
import { Button, buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

import type { Folder, FolderTreeNode } from '../../types/folder'
import { formatFolderDate, getFolderPath } from '../../utils/folder-tree'
import { FilesSection } from './files-section'
import { FolderBreadcrumb } from './folder-breadcrumb'
import { FoldersSection } from './folders-section'

interface ProjectContentsPanelProps {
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
  onRenameFolder: (folder: Folder) => void
  onDeleteFolder: (folder: Folder) => void
  onRetry: () => void
}

export function ProjectContentsPanel({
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
  onRenameFolder,
  onDeleteFolder,
  onRetry,
}: ProjectContentsPanelProps) {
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
        <FolderBreadcrumb
          projectId={projectId}
          activeFolder={activeFolder}
          ancestors={ancestors}
        />

        {activeFolder !== null ? (
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/80 pb-4">
            <div className="flex min-w-0 items-start gap-3">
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
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  onRenameFolder(activeFolder)
                }}
              >
                <PencilSimpleIcon data-icon="inline-start" aria-hidden="true" />
                Rename
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => {
                  onDeleteFolder(activeFolder)
                }}
              >
                <TrashIcon data-icon="inline-start" aria-hidden="true" />
                Delete
              </Button>
            </div>
          </div>
        ) : null}
      </div>

      {canCreateFolder ? (
        <FoldersSection
          projectId={projectId}
          activeFolder={activeFolder}
          childFolders={childFolders}
          onCreateFolder={onCreateFolder}
          onCreateInFolder={onCreateInFolder}
          onRenameFolder={onRenameFolder}
          onDeleteFolder={onDeleteFolder}
        />
      ) : null}

      <FilesSection activeFolder={activeFolder} />
    </div>
  )
}
