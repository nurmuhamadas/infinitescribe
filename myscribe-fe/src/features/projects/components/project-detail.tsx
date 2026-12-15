import { useState } from 'react'
import {
  FolderSimpleIcon,
  PencilSimpleIcon,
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

import { useProject } from '../hooks/use-project'
import { CreateProjectDialog } from './create-project-dialog'
import { DeleteProjectDialog } from './delete-project-dialog'
import { ProjectsQueryError } from './projects-query-error'

interface ProjectDetailProps {
  projectId: string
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
      className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-6 py-12 sm:py-16"
    >
      <span className="sr-only">Loading project…</span>
      <div className="flex flex-col gap-3" aria-hidden="true">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[16rem_1fr]" aria-hidden="true">
        <Skeleton className="hidden h-56 rounded-xl lg:block" />
        <Skeleton className="h-56 rounded-xl" />
      </div>
    </section>
  )
}

function FoldersEmptyMessage() {
  return <p className="text-sm text-muted-foreground italic">No folders yet</p>
}

export function ProjectDetail({ projectId }: ProjectDetailProps) {
  const navigate = useNavigate()
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const {
    data: project,
    error,
    isError,
    isFetching,
    isPending,
    refetch,
  } = useProject(projectId)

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
    <section className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-6 py-12 sm:py-16">
      <header className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-4">
          <nav
            aria-label="Breadcrumb"
            className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground"
          >
            <Link
              to="/projects"
              className="shrink-0 transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:outline-none"
            >
              Projects
            </Link>
            <span aria-hidden="true">/</span>
            <span className="truncate font-medium text-foreground">
              {project.name}
            </span>
          </nav>

          <Sheet>
            <SheetTrigger
              render={
                <Button variant="outline" size="sm" className="lg:hidden" />
              }
            >
              <FolderSimpleIcon aria-hidden="true" />
              Folders
            </SheetTrigger>
            <SheetContent side="left">
              <SheetHeader>
                <SheetTitle>Folders</SheetTitle>
              </SheetHeader>
              <div className="mt-4">
                <FoldersEmptyMessage />
              </div>
            </SheetContent>
          </Sheet>
        </div>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <h1 className="font-heading text-3xl font-semibold tracking-tight text-foreground">
            {project.name}
          </h1>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setIsEditOpen(true)
              }}
            >
              <PencilSimpleIcon aria-hidden="true" />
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
              <TrashIcon aria-hidden="true" />
              Delete
            </Button>
          </div>
        </div>

        <p
          className={cn(
            'max-w-prose text-sm text-muted-foreground',
            project.description === null && 'italic',
          )}
        >
          {project.description ?? 'No description'}
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[16rem_1fr]">
        <aside
          aria-label="Folders"
          className="hidden rounded-xl border border-border bg-muted/30 p-4 lg:block"
        >
          <h2 className="font-heading text-sm font-semibold tracking-tight text-foreground">
            Folders
          </h2>
          <div className="mt-3">
            <FoldersEmptyMessage />
          </div>
        </aside>

        <dl className="flex flex-wrap content-start gap-x-8 gap-y-3 border-t border-border pt-6 text-xs text-muted-foreground lg:border-t-0 lg:pt-0">
          <div>
            <dt className="font-medium text-foreground">Contents</dt>
            <dd className="mt-1">
              {project.folder_count} folders · {project.item_count} files
            </dd>
          </div>
          <div>
            <dt className="font-medium text-foreground">Created</dt>
            <dd className="mt-1">
              <time dateTime={project.created_at}>
                {formatTimestamp(project.created_at)}
              </time>
            </dd>
          </div>
          <div>
            <dt className="font-medium text-foreground">Updated</dt>
            <dd className="mt-1">
              <time dateTime={project.updated_at}>
                {formatTimestamp(project.updated_at)}
              </time>
            </dd>
          </div>
        </dl>
      </div>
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
