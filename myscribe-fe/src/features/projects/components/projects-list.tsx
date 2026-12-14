import { FolderDashedIcon, PlusIcon } from '@phosphor-icons/react'

import { AppState } from '@/components/app-state'
import { Button } from '@/components/ui/button'

import { useProjects } from '../hooks/use-projects'
import { ProjectCard } from './project-card'
import { ProjectCardSkeleton } from './project-card-skeleton'
import { ProjectsQueryError } from './projects-query-error'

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
      <ProjectsQueryError
        title="Could not load projects"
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
