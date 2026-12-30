import { useCallback, useState } from 'react'
import { WarningCircleIcon, XIcon } from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import { NotFound } from '@/components/layout'
import { Button } from '@/components/ui/button'
import { ApiError } from '@/lib/http-client'

import { FolderActionsProvider } from '../../context/folder-actions-provider'
import { useFolderDrag } from '../../context/folder-drag-context'
import { FolderDragProvider } from '../../context/folder-drag-provider'
import { useFolderTreeExpansion } from '../../hooks/use-folder-tree-expansion'
import { useProject } from '../../hooks/use-project'
import { useProjectFolderTree } from '../../hooks/use-project-folder-tree'
import {
  getFileMoveErrorMessage,
  getFolderMutationErrorMessage,
} from '../../utils/error-message'
import { getFolderAncestors, getFolderPath } from '../../utils/folder-tree'
import { FolderTreePanel } from '../folder-tree-panel/folder-tree-panel'
import { ProjectContentsPanel } from '../project-contents-panel/project-contents-panel'
import { ProjectsQueryError } from '../projects-query-error'
import { ProjectDetailHeader } from './project-detail-header'
import { ProjectDetailLoading } from './project-detail-loading'
import { ProjectFolderDialogs } from './project-folder-dialogs'

interface ProjectDetailProps {
  projectId: string
  folderId?: string | undefined
}

function FolderDropErrorBanner() {
  const { t } = useTranslation()
  const { dropError, clearDropError } = useFolderDrag()
  if (dropError === null) {
    return null
  }

  const message =
    dropError.kind === 'file'
      ? getFileMoveErrorMessage(dropError.error)
      : getFolderMutationErrorMessage(
          dropError.error,
          t('folders.dialogs.moveFolderErrorFallback'),
        )

  return (
    <div
      role="alert"
      className="flex items-start justify-between gap-3 rounded-lg border border-destructive/25 bg-destructive/4 px-3.5 py-2.5 text-sm text-destructive"
    >
      <div className="flex items-start gap-2">
        <WarningCircleIcon
          className="mt-0.5 size-4 shrink-0"
          aria-hidden="true"
        />
        <p className="leading-relaxed">{message}</p>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        aria-label={t('folders.dismissMoveError')}
        onClick={clearDropError}
        className="shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
      >
        <XIcon aria-hidden="true" />
      </Button>
    </div>
  )
}

export function ProjectDetail({ projectId, folderId }: ProjectDetailProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const activeFolderId = folderId ?? null
  const {
    data: project,
    error,
    isError,
    isFetching,
    isPending,
    refetch,
  } = useProject(projectId)
  const { ancestors: activeAncestors, nodeById } = useProjectFolderTree(
    projectId,
    activeFolderId,
    { refetchOnMount: true },
  )

  const { collapsedFolderIds, toggleFolder, expandFolders } =
    useFolderTreeExpansion(projectId, activeAncestors)

  const navigateToFolder = (nextFolderId: string | null) => {
    void navigate(getFolderPath(projectId, nextFolderId))
  }

  const handleBeforeFolderAction = useCallback(() => {
    setIsSheetOpen(false)
  }, [])

  const sharedFolderTreeProps = {
    projectId,
    activeFolderId,
    collapsedFolderIds,
    onToggleFolder: toggleFolder,
  }

  if (isPending) {
    return <ProjectDetailLoading />
  }

  if (isError) {
    if (error instanceof ApiError && error.status === 404) {
      return (
        <NotFound
          title={t('projects.notFound.title')}
          description={t('projects.notFound.description')}
        />
      )
    }

    return (
      <section className="mx-auto w-full max-w-3xl px-6 py-16 sm:py-24">
        <ProjectsQueryError
          title={t('projects.loadProjectError')}
          error={error}
          isRetrying={isFetching}
          onRetry={() => {
            void refetch()
          }}
        />
      </section>
    )
  }

  return (
    <FolderActionsProvider onBeforeAction={handleBeforeFolderAction}>
      <FolderDragProvider
        projectId={project.id}
        onMoved={(movedFolder) => {
          if (movedFolder.parent_id !== null) {
            expandFolders(
              getFolderAncestors(movedFolder.parent_id, nodeById).map(
                (folder) => folder.id,
              ),
            )
          }
        }}
        onFileMoved={(movedFile) => {
          if (movedFile.folder_id !== null) {
            expandFolders(
              getFolderAncestors(movedFile.folder_id, nodeById).map(
                (folder) => folder.id,
              ),
            )
          }
        }}
      >
        <section className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-6 py-10 sm:py-14">
          <ProjectDetailHeader
            project={project}
            isSheetOpen={isSheetOpen}
            onSheetOpenChange={setIsSheetOpen}
            mobileFolderTree={
              <FolderTreePanel
                {...sharedFolderTreeProps}
                onSelectFolder={(nextFolderId) => {
                  navigateToFolder(nextFolderId)
                  setIsSheetOpen(false)
                }}
              />
            }
          />

          <FolderDropErrorBanner />

          <div className="grid gap-6 lg:grid-cols-[17rem_1fr]">
            <aside
              aria-label={t('folders.heading')}
              className="hidden rounded-xl border border-border bg-card p-4 lg:block"
            >
              <div className="px-1 pb-2.5">
                <h2 className="font-heading text-sm font-semibold tracking-tight text-foreground">
                  {t('folders.heading')}
                </h2>
              </div>
              <FolderTreePanel
                {...sharedFolderTreeProps}
                onSelectFolder={navigateToFolder}
              />
            </aside>

            <ProjectContentsPanel
              projectId={project.id}
              projectName={project.name}
              projectFileCount={project.file_count}
              activeFolderId={activeFolderId}
            />
          </div>

          <ProjectFolderDialogs
            projectId={project.id}
            activeFolderId={activeFolderId}
            onExpandFolders={expandFolders}
            onNavigateToFolder={navigateToFolder}
          />
        </section>
      </FolderDragProvider>
    </FolderActionsProvider>
  )
}
