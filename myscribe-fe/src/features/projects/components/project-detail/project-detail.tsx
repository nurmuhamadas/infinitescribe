import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'

import { NotFound } from '@/components/layout'
import { ApiError } from '@/lib/http-client'

import { useFolderTreeExpansion } from '../../hooks/use-folder-tree-expansion'
import { useFolders } from '../../hooks/use-folders'
import { useProject } from '../../hooks/use-project'
import { MAX_FOLDER_DEPTH, type Folder } from '../../types/folder'
import {
  buildFolderTree,
  getFolderAncestors,
  getFolderPath,
} from '../../utils/folder-tree'
import {
  CreateFolderDialog,
  type FolderDestination,
} from '../create-folder-dialog'
import { CreateProjectDialog } from '../create-project-dialog'
import { DeleteFolderDialog } from '../delete-folder-dialog'
import { DeleteProjectDialog } from '../delete-project-dialog'
import { FolderTreePanel } from '../folder-tree-panel/folder-tree-panel'
import { MoveFolderDialog } from '../move-folder-dialog'
import { ProjectContentsPanel } from '../project-contents-panel/project-contents-panel'
import { ProjectsQueryError } from '../projects-query-error'
import { RenameFolderDialog } from '../rename-folder-dialog'
import { ProjectDetailHeader } from './project-detail-header'
import { ProjectDetailLoading } from './project-detail-loading'
import { ProjectDetailMeta } from './project-detail-meta'

interface ProjectDetailProps {
  projectId: string
  folderId?: string | undefined
}

export function ProjectDetail({ projectId, folderId }: ProjectDetailProps) {
  const navigate = useNavigate()
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const [isCreateFolderOpen, setIsCreateFolderOpen] = useState(false)
  const [createFolderParent, setCreateFolderParent] =
    useState<FolderDestination | null>(null)
  const [renameFolderTarget, setRenameFolderTarget] = useState<Folder | null>(
    null,
  )
  const [folderToMove, setFolderToMove] = useState<Folder | null>(null)
  const [folderToDelete, setFolderToDelete] = useState<Folder | null>(null)
  const activeFolderId = folderId ?? null
  const {
    data: project,
    error,
    isError,
    isFetching,
    isPending,
    refetch,
  } = useProject(projectId)
  const {
    data: folders = [],
    isError: isFoldersError,
    isFetching: isFoldersFetching,
    isPending: isFoldersPending,
    refetch: refetchFolders,
  } = useFolders(projectId)
  const { roots: folderTree, nodeById } = useMemo(
    () => buildFolderTree(folders),
    [folders],
  )

  const activeFolderNode =
    activeFolderId !== null ? (nodeById.get(activeFolderId) ?? null) : null
  const activeFolder = activeFolderNode?.folder ?? null
  const activeFolderDepth = activeFolderNode?.depth ?? 0
  const isAtMaxDepth = activeFolderDepth >= MAX_FOLDER_DEPTH
  const isFolderNotFound =
    activeFolderId !== null &&
    !isFoldersPending &&
    !isFoldersError &&
    activeFolder === null
  const activeAncestors = useMemo(
    () =>
      activeFolder !== null
        ? getFolderAncestors(activeFolder.id, nodeById)
        : [],
    [activeFolder, nodeById],
  )
  const childFolders = activeFolderNode?.children ?? folderTree

  const { collapsedFolderIds, toggleFolder, expandFolders } =
    useFolderTreeExpansion(projectId, activeAncestors)

  const navigateToFolder = (nextFolderId: string | null) => {
    void navigate(getFolderPath(projectId, nextFolderId))
  }

  const handleOpenCreateFromHeader = () => {
    setCreateFolderParent(
      activeFolder !== null
        ? { id: activeFolder.id, name: activeFolder.name }
        : null,
    )
    setIsCreateFolderOpen(true)
  }

  const handleCreateInFolder = (folder: Folder) => {
    setIsSheetOpen(false)
    setCreateFolderParent({ id: folder.id, name: folder.name })
    setIsCreateFolderOpen(true)
  }

  const handleRenameFolder = (folder: Folder) => {
    setIsSheetOpen(false)
    setRenameFolderTarget(folder)
  }

  const handleMoveFolder = (folder: Folder) => {
    setIsSheetOpen(false)
    setFolderToMove(folder)
  }

  const handleDeleteFolder = (folder: Folder) => {
    setIsSheetOpen(false)
    setFolderToDelete(folder)
  }

  const sharedFolderTreeProps = {
    roots: folderTree,
    activeFolderId,
    collapsedFolderIds,
    isPending: isFoldersPending,
    isError: isFoldersError,
    isFetching: isFoldersFetching,
    onToggleFolder: toggleFolder,
    onCreateInFolder: handleCreateInFolder,
    onRenameFolder: handleRenameFolder,
    onMoveFolder: handleMoveFolder,
    onDeleteFolder: handleDeleteFolder,
    onRetry: () => {
      void refetchFolders()
    },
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
        onEdit={() => {
          setIsEditOpen(true)
        }}
        onDelete={() => {
          setIsDeleteOpen(true)
        }}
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
          activeFolder={activeFolder}
          ancestors={activeAncestors}
          childFolders={childFolders}
          canCreateFolder={!isAtMaxDepth}
          isPending={isFoldersPending && activeFolderId !== null}
          isError={isFoldersError && activeFolderId !== null}
          isFetching={isFoldersFetching}
          isFolderNotFound={isFolderNotFound}
          onCreateFolder={handleOpenCreateFromHeader}
          onCreateInFolder={handleCreateInFolder}
          onRenameFolder={handleRenameFolder}
          onMoveFolder={handleMoveFolder}
          onDeleteFolder={handleDeleteFolder}
          onRetry={() => {
            void refetchFolders()
          }}
        />
      </div>

      <CreateFolderDialog
        projectId={project.id}
        open={isCreateFolderOpen}
        onOpenChange={setIsCreateFolderOpen}
        parentFolder={createFolderParent}
        onCreated={(created) => {
          if (created.parent_id !== null) {
            expandFolders(
              getFolderAncestors(created.parent_id, nodeById).map(
                (folder) => folder.id,
              ),
            )
          }
          navigateToFolder(created.id)
        }}
      />
      <RenameFolderDialog
        projectId={project.id}
        folder={renameFolderTarget}
        open={renameFolderTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setRenameFolderTarget(null)
          }
        }}
      />
      <MoveFolderDialog
        projectId={project.id}
        folder={folderToMove}
        folderTree={folderTree}
        nodeById={nodeById}
        open={folderToMove !== null}
        onOpenChange={(open) => {
          if (!open) {
            setFolderToMove(null)
          }
        }}
        onMoved={(movedFolder) => {
          if (movedFolder.parent_id !== null) {
            expandFolders(
              getFolderAncestors(movedFolder.parent_id, nodeById).map(
                (folder) => folder.id,
              ),
            )
          }
        }}
      />
      <CreateProjectDialog
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        project={project}
      />
      <DeleteFolderDialog
        projectId={project.id}
        open={folderToDelete !== null}
        onOpenChange={(open) => {
          if (!open) {
            setFolderToDelete(null)
          }
        }}
        folder={folderToDelete}
        onDeleted={(deletedFolder) => {
          const affectsActivePath = activeAncestors.some(
            (ancestor) => ancestor.id === deletedFolder.id,
          )
          if (affectsActivePath) {
            navigateToFolder(deletedFolder.parent_id)
          }
        }}
      />
      <DeleteProjectDialog
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        project={project}
        onDeleted={() => {
          void navigate('/projects')
        }}
      />
    </section>
  )
}
