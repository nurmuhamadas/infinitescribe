import {
  FolderDashedIcon,
  PlusIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react'

import { AppState } from '@/components/app-state'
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

interface ProjectsEmptyProps {
  onCreateProject?: (() => void) | undefined
}

function ProjectsEmpty({ onCreateProject }: ProjectsEmptyProps) {
  return (
    <AppState
      icon={<FolderDashedIcon />}
      title="No projects yet"
      description="Projects you create will appear here, ready for transcription work."
      primaryAction={
        onCreateProject !== undefined ? (
          <Button type="button" onClick={onCreateProject}>
            <PlusIcon />
            Create project
          </Button>
        ) : undefined
      }
    />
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
    <AppState
      role="alert"
      className="border-solid border-destructive/30 bg-destructive/5"
      icon={<WarningCircleIcon className="text-destructive" />}
      title="Could not load projects"
      description={`${reason} Try again in a moment.`}
      primaryAction={
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          disabled={isRetrying}
        >
          {isRetrying ? 'Retrying…' : 'Retry'}
        </Button>
      }
    />
  )
}

export interface ProjectsListProps {
  onCreateProject?: (() => void) | undefined
}

export function ProjectsList({ onCreateProject }: ProjectsListProps) {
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
    return <ProjectsEmpty onCreateProject={onCreateProject} />
  }

  return (
    <ul className={gridClassName}>
      {data.items.map((project) => (
        <ProjectCard key={project.id} project={project} />
      ))}
    </ul>
  )
}
