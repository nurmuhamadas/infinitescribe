import { useMemo, useState } from 'react'
import {
  CaretRightIcon,
  FolderSimpleIcon,
  PencilSimpleIcon,
  PlusIcon,
  TrashIcon,
} from '@phosphor-icons/react'
import { Link, useNavigate } from 'react-router'

import { NotFound } from '@/components/layout'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { ApiError } from '@/lib/http-client'
import { cn } from '@/lib/utils'

import { useFolders } from '../hooks/use-folders'
import { useProject } from '../hooks/use-project'
import { MAX_FOLDER_DEPTH, type Folder } from '../types/folder'
import {
  buildFolderTree,
  getFolderAncestors,
  getFolderPath,
} from '../utils/folder-tree'
import {
  CreateFolderDialog,
  type FolderDestination,
} from './create-folder-dialog'
import { CreateProjectDialog } from './create-project-dialog'
import { DeleteProjectDialog } from './delete-project-dialog'
import { FolderTreePanel } from './folder-tree-panel'
import { FolderWorkspacePanel } from './folder-workspace-panel'
import { ProjectsQueryError } from './projects-query-error'

interface ProjectDetailProps {
  projectId: string
  folderId?: string | undefined
}

const timestampFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
})

const formatTimestamp = (iso: string): string =>
  timestampFormatter.format(new Date(iso))

function ProjectDetailLoading() {
  return (
    <section
      role="status"
      aria-live="polite"
      className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-6 py-10 sm:py-14"
    >
      <span className="sr-only">Loading project…</span>
      <div className="flex flex-col gap-3" aria-hidden="true">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <Skeleton className="h-12 w-full rounded-lg" aria-hidden="true" />
      <div className="grid gap-6 lg:grid-cols-[16rem_1fr]" aria-hidden="true">
        <Skeleton className="hidden h-56 rounded-xl lg:block" />
        <Skeleton className="h-56 rounded-xl" />
      </div>
    </section>
  )
}

export function ProjectDetail({ projectId, folderId }: ProjectDetailProps) {
  const navigate = useNavigate()
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const [isCreateFolderOpen, setIsCreateFolderOpen] = useState(false)
  const [createFolderParent, setCreateFolderParent] =
    useState<FolderDestination | null>(null)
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
  const isCreateFolderDisabled =
    isAtMaxDepth || (activeFolderId !== null && activeFolder === null)
  const activeAncestors = useMemo(
    () =>
      activeFolder !== null
        ? getFolderAncestors(activeFolder.id, nodeById)
        : [],
    [activeFolder, nodeById],
  )
  const childFolders = activeFolderNode?.children ?? folderTree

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

  const sharedFolderTreeProps = {
    roots: folderTree,
    activeFolderId,
    isPending: isFoldersPending,
    isError: isFoldersError,
    isFetching: isFoldersFetching,
    onCreateInFolder: handleCreateInFolder,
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
      <header className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <nav
            aria-label="Breadcrumb"
            className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground"
          >
            <Link
              to="/projects"
              className="shrink-0 rounded-sm transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
            >
              Projects
            </Link>
            <CaretRightIcon
              className="size-3.5 shrink-0 text-muted-foreground/70"
              aria-hidden="true"
            />
            <span className="truncate font-medium text-foreground">
              {project.name}
            </span>
          </nav>

          <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
            <SheetTrigger
              render={
                <Button variant="outline" size="sm" className="lg:hidden" />
              }
            >
              <FolderSimpleIcon data-icon="inline-start" aria-hidden="true" />
              Folders
            </SheetTrigger>
            <SheetContent side="left">
              <SheetHeader>
                <SheetTitle>Folders</SheetTitle>
              </SheetHeader>
              <div className="px-4 pt-2">
                <FolderTreePanel
                  {...sharedFolderTreeProps}
                  onSelectFolder={(nextFolderId) => {
                    navigateToFolder(nextFolderId)
                    setIsSheetOpen(false)
                  }}
                />
              </div>
            </SheetContent>
          </Sheet>
        </div>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-1.5">
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {project.name}
            </h1>
            <p
              className={cn(
                'max-w-prose text-sm leading-relaxed text-muted-foreground',
                project.description === null && 'italic',
              )}
            >
              {project.description ?? 'No description'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              disabled={isCreateFolderDisabled}
              title={
                isAtMaxDepth
                  ? `Folders can be nested up to ${String(MAX_FOLDER_DEPTH)} levels deep`
                  : undefined
              }
              onClick={handleOpenCreateFromHeader}
            >
              <PlusIcon data-icon="inline-start" aria-hidden="true" />
              New folder
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setIsEditOpen(true)
              }}
            >
              <PencilSimpleIcon data-icon="inline-start" aria-hidden="true" />
              Edit
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => {
                setIsDeleteOpen(true)
              }}
            >
              <TrashIcon data-icon="inline-start" aria-hidden="true" />
              Delete
            </Button>
          </div>
        </div>
      </header>

      <dl className="flex flex-wrap items-center gap-x-8 gap-y-3 border-y border-border py-3.5 text-xs tabular-nums">
        <div className="flex items-center gap-2">
          <dt className="text-muted-foreground">Folders</dt>
          <dd className="font-medium text-foreground">
            {project.folder_count} folders
          </dd>
        </div>
        <div className="flex items-center gap-2">
          <dt className="text-muted-foreground">Files</dt>
          <dd className="font-medium text-foreground">
            {project.file_count} files
          </dd>
        </div>
        <div className="flex items-center gap-2">
          <dt className="text-muted-foreground">Created</dt>
          <dd className="font-medium text-foreground">
            <time dateTime={project.created_at}>
              {formatTimestamp(project.created_at)}
            </time>
          </dd>
        </div>
        <div className="flex items-center gap-2">
          <dt className="text-muted-foreground">Updated</dt>
          <dd className="font-medium text-foreground">
            <time dateTime={project.updated_at}>
              {formatTimestamp(project.updated_at)}
            </time>
          </dd>
        </div>
      </dl>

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

        <FolderWorkspacePanel
          projectId={project.id}
          activeFolder={activeFolder}
          ancestors={activeAncestors}
          childFolders={childFolders}
          isPending={isFoldersPending && activeFolderId !== null}
          isError={isFoldersError && activeFolderId !== null}
          isFetching={isFoldersFetching}
          isFolderNotFound={isFolderNotFound}
          onCreateInFolder={handleCreateInFolder}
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
          navigateToFolder(created.id)
        }}
      />
      <CreateProjectDialog
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        project={project}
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
