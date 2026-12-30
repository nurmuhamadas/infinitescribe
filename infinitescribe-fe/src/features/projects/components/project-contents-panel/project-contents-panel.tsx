import { useCallback, useMemo, useState } from 'react'
import {
  ArrowClockwiseIcon,
  FolderSimpleDashedIcon,
  FolderSimpleIcon,
  MagnifyingGlassIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { AppState } from '@/components/common/app-state'
import { SearchInput } from '@/components/common/search-input'
import { Button, buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { FilesSection, useFiles } from '@/features/files'
import { useProjectDetailTour } from '@/lib/tour'

import { useFolderActions } from '../../context/folder-actions-context'
import { useFolderDrag } from '../../context/folder-drag-context'
import { useProjectFolderTree } from '../../hooks/use-project-folder-tree'
import { projectsQueryKey } from '../../hooks/use-projects'
import {
  getFolderPath,
  getRelativeFolderPath,
  searchFoldersInSubtree,
} from '../../utils/folder-tree'
import { FolderActionsMenu } from '../folder-actions-menu'
import { FolderBreadcrumb } from './folder-breadcrumb'
import { FoldersSection } from './folders-section'

interface ProjectContentsPanelProps {
  projectId: string
  projectName: string
  projectFileCount?: number | undefined
  activeFolderId: string | null
}

export function ProjectContentsPanel({
  projectId,
  projectName,
  projectFileCount = 0,
  activeFolderId,
}: ProjectContentsPanelProps) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { moveFile } = useFolderActions()
  const { isPendingMove } = useFolderDrag()
  const {
    activeFolder,
    ancestors,
    childFolders,
    nodeById,
    canCreateFolder,
    isFolderNotFound,
    isPending,
    isError,
    isFetching,
    refetch,
  } = useProjectFolderTree(projectId, activeFolderId)
  const isActiveFolderPending = isPending && activeFolderId !== null
  const isActiveFolderError = isError && activeFolderId !== null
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
  const resolvedActiveFolderId = activeFolder?.id ?? null
  const { data: visibleFiles } = useFiles(
    projectId,
    resolvedActiveFolderId,
    '',
    {
      enabled: !isSearching && !isPending && !isError && !isFolderNotFound,
      refetchOnMount: false,
      retryOnMount: false,
    },
  )
  const {
    data: searchFiles,
    isPending: isSearchFilesPending,
    isError: isSearchFilesError,
  } = useFiles(projectId, resolvedActiveFolderId, trimmedQuery, {
    enabled: isSearching,
    refetchOnMount: false,
    retryOnMount: false,
  })
  const hasMatchingFiles =
    isSearchFilesPending || isSearchFilesError || searchFiles.length > 0
  const showEmptySearchState =
    isSearching && matchingFolders.length === 0 && !hasMatchingFiles
  const getFileFolderPath = useCallback(
    (fileFolderId: string | null): string | null =>
      getRelativeFolderPath(fileFolderId, resolvedActiveFolderId, nodeById),
    [nodeById, resolvedActiveFolderId],
  )
  const searchScopeName = activeFolder?.name ?? projectName
  const hasNestedFolder = useMemo(
    () => Array.from(nodeById.values()).some((node) => node.depth >= 2),
    [nodeById],
  )

  useProjectDetailTour({
    isReady: !isPending && !isError && !isFolderNotFound && !isSearching,
    canCreateFolder,
    hasVisibleFolderCard: childFolders.length > 0,
    hasNestedFolder,
    totalFolderCount: nodeById.size,
    projectFileCount,
    visibleFileCount: visibleFiles?.length ?? 0,
  })

  if (isActiveFolderPending) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-w-0 flex-col gap-6"
      >
        <span className="sr-only">{t('folders.loadingFolder')}</span>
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

  if (isActiveFolderError) {
    return (
      <AppState
        role="alert"
        icon={<WarningCircleIcon weight="duotone" />}
        title={t('folders.loadFolderError')}
        description={t('folders.loadFolderErrorDescription')}
        primaryAction={
          <Button
            type="button"
            variant="outline"
            disabled={isFetching}
            onClick={() => {
              void refetch()
            }}
          >
            <ArrowClockwiseIcon data-icon="inline-start" aria-hidden="true" />
            {t('common.retry')}
          </Button>
        }
        secondaryAction={
          <Link
            to={projectRootHref}
            className={buttonVariants({ variant: 'ghost' })}
          >
            {t('folders.backToRoot')}
          </Link>
        }
      />
    )
  }

  if (isFolderNotFound) {
    return (
      <AppState
        icon={<FolderSimpleDashedIcon weight="duotone" />}
        title={t('folders.notFound.title')}
        description={t('folders.notFound.description')}
        primaryAction={
          <Link
            to={projectRootHref}
            className={buttonVariants({ variant: 'outline' })}
          >
            {t('folders.backToRoot')}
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
          <div className="flex items-center justify-between gap-3 border-b border-border/80 pb-4">
            <div className="flex min-w-0 items-center gap-3">
              <span
                className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-primary/15 bg-primary/7 text-primary"
                aria-hidden="true"
              >
                <FolderSimpleIcon weight="duotone" className="size-4.5" />
              </span>
              <h2 className="truncate font-heading text-xl font-semibold tracking-tight text-foreground">
                {activeFolder.name}
              </h2>
            </div>
            <FolderActionsMenu
              folder={activeFolder}
              canNest={false}
              triggerVariant="outline"
            />
          </div>
        ) : null}
      </div>

      <SearchInput
        value={searchQuery}
        onValueChange={setSearchQuery}
        ariaLabel={t('folders.search.ariaLabel', { name: searchScopeName })}
        placeholder={t('folders.search.placeholder', { name: searchScopeName })}
      />

      {showEmptySearchState ? (
        <AppState
          icon={<MagnifyingGlassIcon weight="duotone" />}
          title={t('folders.search.noMatchTitle')}
          description={t('folders.search.noMatchDescription', {
            name: searchScopeName,
            query: trimmedQuery,
          })}
          primaryAction={
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setSearchQuery('')
              }}
            >
              {t('common.clearSearch')}
            </Button>
          }
          className="border-dashed bg-muted/25 py-12"
        />
      ) : (
        <>
          {(!isSearching && canCreateFolder) ||
          (isSearching && matchingFolders.length > 0) ? (
            <FoldersSection
              projectId={projectId}
              activeFolder={activeFolder}
              folders={
                isSearching
                  ? matchingFolders
                  : childFolders.map((node) => ({ node, relativePath: null }))
              }
            />
          ) : null}

          <FilesSection
            projectId={projectId}
            activeFolderId={resolvedActiveFolderId}
            activeFolderName={activeFolder?.name ?? null}
            searchQuery={trimmedQuery}
            onFileUploaded={() =>
              queryClient.invalidateQueries({ queryKey: projectsQueryKey })
            }
            onFileDeleted={() =>
              queryClient.invalidateQueries({ queryKey: projectsQueryKey })
            }
            onMoveFile={moveFile}
            isDraggable
            isDragDisabled={isPendingMove}
            getFileFolderPath={getFileFolderPath}
          />
        </>
      )}
    </div>
  )
}
