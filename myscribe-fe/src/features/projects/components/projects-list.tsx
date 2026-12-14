import { FolderDashedIcon, WarningCircleIcon } from '@phosphor-icons/react'

import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { ApiError } from '@/lib/http-client'

import { useProjects } from '../hooks/use-projects'
import { ProjectCard } from './project-card'
import { ProjectCardSkeleton } from './project-card-skeleton'

const gridClassName = 'grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3'

function ProjectsLoading() {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-5">
      <span className="sr-only">Loading projects…</span>
      <ul className={gridClassName} aria-hidden="true">
        {Array.from({ length: 6 }, (_, index) => (
          <ProjectCardSkeleton key={index} />
        ))}
      </ul>
    </div>
  )
}

function ProjectsEmpty() {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-muted/30 px-6 py-16 text-center">
      <FolderDashedIcon
        className="size-10 text-muted-foreground"
        aria-hidden="true"
      />
      <h2 className="mt-4 font-heading text-lg font-semibold tracking-tight">
        No projects yet
      </h2>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        Projects you create will appear here, ready for transcription work.
      </p>
    </div>
  )
}

interface ProjectsErrorProps {
  error: unknown
  onRetry: () => void
  isRetrying: boolean
}

function ProjectsError({ error, onRetry, isRetrying }: ProjectsErrorProps) {
  const reason =
    error instanceof ApiError
      ? `The server answered with HTTP ${String(error.status)}.`
      : 'The server could not be reached.'

  return (
    <Alert variant="destructive">
      <WarningCircleIcon aria-hidden="true" />
      <AlertTitle>Could not load projects</AlertTitle>
      <AlertDescription>{reason} Try again in a moment.</AlertDescription>
      <AlertAction>
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          disabled={isRetrying}
        >
          {isRetrying ? 'Retrying…' : 'Retry'}
        </Button>
      </AlertAction>
    </Alert>
  )
}

export function ProjectsList() {
  const { data, error, isError, isFetching, isPending, refetch } = useProjects()

  if (isPending) {
    return <ProjectsLoading />
  }

  if (isError) {
    return (
      <ProjectsError
        error={error}
        isRetrying={isFetching}
        onRetry={() => {
          void refetch()
        }}
      />
    )
  }

  if (data.items.length === 0) {
    return <ProjectsEmpty />
  }

  return (
    <ul className={gridClassName}>
      {data.items.map((project) => (
        <ProjectCard key={project.id} project={project} />
      ))}
    </ul>
  )
}
