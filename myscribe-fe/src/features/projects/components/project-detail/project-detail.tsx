import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router'

import { NotFound } from '@/components/layout'
import { ApiError } from '@/lib/http-client'

import { FolderActionsProvider } from '../../context/folder-actions-provider'
import { useFolderTreeExpansion } from '../../hooks/use-folder-tree-expansion'
import { useProject } from '../../hooks/use-project'
import { useProjectFolderTree } from '../../hooks/use-project-folder-tree'
import { getFolderPath } from '../../utils/folder-tree'
import { FolderTreePanel } from '../folder-tree-panel/folder-tree-panel'
import { ProjectContentsPanel } from '../project-contents-panel/project-contents-panel'
import { ProjectsQueryError } from '../projects-query-error'
import { ProjectDetailHeader } from './project-detail-header'
import { ProjectDetailLoading } from './project-detail-loading'
import { ProjectDetailMeta } from './project-detail-meta'
import { ProjectFolderDialogs } from './project-folder-dialogs'

interface ProjectDetailProps {
  projectId: string
  folderId?: string | undefined
}

export function ProjectDetail({ projectId, folderId }: ProjectDetailProps) {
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
  const { ancestors: activeAncestors } = useProjectFolderTree(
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
          title="Project not found"
          description="This project doesn’t exist or may have been deleted."
        />
      )
    }

    return (
      <section className="mx-auto w-full max-w-3xl px-6 py-16 sm:py-24">
        <ProjectsQueryError
          title="Could not load project"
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

        <ProjectDetailMeta project={project} />

        <div className="grid gap-6 lg:grid-cols-[17rem_1fr]">
          <aside
            aria-label="Folders"
            className="hidden rounded-xl border border-border bg-card p-4 lg:block"
          >
            <div className="flex items-center justify-between gap-2 px-1 pb-2.5">
              <h2 className="font-heading text-sm font-semibold tracking-tight text-foreground">
                Folders
              </h2>
              <span className="text-xs text-muted-foreground tabular-nums">
                {project.folder_count}
              </span>
            </div>
            <FolderTreePanel
              {...sharedFolderTreeProps}
              onSelectFolder={navigateToFolder}
            />
          </aside>

          <ProjectContentsPanel
            projectId={project.id}
            projectName={project.name}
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
    </FolderActionsProvider>
  )
}
