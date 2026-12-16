import { useMemo, useState } from 'react'
import {
  ArrowClockwiseIcon,
  ArrowsLeftRightIcon,
  FolderSimpleDashedIcon,
  FolderSimpleIcon,
  MagnifyingGlassIcon,
  PencilSimpleIcon,
  TrashIcon,
  WarningCircleIcon,
  XIcon,
} from '@phosphor-icons/react'
import { Link } from 'react-router'

import { AppState } from '@/components/app-state'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'

import type { Folder, FolderTreeNode } from '../../types/folder'
import {
  formatFolderDate,
  getFolderPath,
  searchFoldersInSubtree,
} from '../../utils/folder-tree'
import { FilesSection } from './files-section'
import { FolderBreadcrumb } from './folder-breadcrumb'
import { FoldersSection } from './folders-section'

interface ProjectContentsPanelProps {
  projectId: string
  projectName: string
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
  onMoveFolder: (folder: Folder) => void
  onDeleteFolder: (folder: Folder) => void
  onRetry: () => void
}

export function ProjectContentsPanel({
  projectId,
  projectName,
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
  onMoveFolder,
  onDeleteFolder,
  onRetry,
}: ProjectContentsPanelProps) {
  const projectRootHref = getFolderPath(projectId)
  const locationKey = `${projectId}:${activeFolder?.id ?? 'root'}`
  const [prevLocationKey, setPrevLocationKey] = useState(locationKey)
  const [searchQuery, setSearchQuery] = useState('')

  if (locationKey !== prevLocationKey) {
    setPrevLocationKey(locationKey)
    setSearchQuery('')
  }

  const trimmedQuery = searchQuery.trim()
  const isSearching = trimmedQuery !== ''
  const matchingFolders = useMemo(
    () =>
      isSearching ? searchFoldersInSubtree(childFolders, trimmedQuery) : [],
    [childFolders, isSearching, trimmedQuery],
  )
  const searchScopeName = activeFolder?.name ?? projectName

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
                variant="outline"
                size="sm"
                onClick={() => {
                  onMoveFolder(activeFolder)
                }}
              >
                <ArrowsLeftRightIcon
                  data-icon="inline-start"
                  aria-hidden="true"
                />
                Move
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

      <div className="relative">
        <MagnifyingGlassIcon
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          aria-label={`Search folders and files in ${searchScopeName}`}
          placeholder={`Search folders and files in ${searchScopeName}…`}
          value={searchQuery}
          onChange={(event) => {
            setSearchQuery(event.target.value)
          }}
          className="bg-card pr-9 pl-9 [&::-webkit-search-cancel-button]:hidden"
        />
        {searchQuery.length > 0 ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="Clear search"
            onClick={() => {
              setSearchQuery('')
            }}
            className="absolute top-1/2 right-1.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <XIcon aria-hidden="true" />
          </Button>
        ) : null}
      </div>

      {isSearching && matchingFolders.length === 0 ? (
        <AppState
          icon={<MagnifyingGlassIcon weight="duotone" />}
          title="No matching folders or files"
          description={`Nothing in ${searchScopeName} matches “${trimmedQuery}”.`}
          primaryAction={
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setSearchQuery('')
              }}
            >
              Clear search
            </Button>
          }
          className="border-dashed bg-muted/25 py-12"
        />
      ) : (
        <>
          {canCreateFolder || (isSearching && matchingFolders.length > 0) ? (
            <FoldersSection
              projectId={projectId}
              activeFolder={activeFolder}
              folders={
                isSearching
                  ? matchingFolders
                  : childFolders.map((node) => ({ node, relativePath: null }))
              }
              onCreateFolder={onCreateFolder}
              onCreateInFolder={onCreateInFolder}
              onRenameFolder={onRenameFolder}
              onMoveFolder={onMoveFolder}
              onDeleteFolder={onDeleteFolder}
            />
          ) : null}

          <FilesSection
            activeFolder={activeFolder}
            searchQuery={trimmedQuery}
          />
        </>
      )}
    </div>
  )
}
