import {
  CaretLeftIcon,
  CaretRightIcon,
  FolderDashedIcon,
  MagnifyingGlassIcon,
  PlusIcon,
} from '@phosphor-icons/react'

import { AppState } from '@/components/app-state'
import { Button } from '@/components/ui/button'

import type { Project, ProjectListResponse } from '../types/project'
import { ProjectCard } from './project-card'
import { ProjectCardSkeleton } from './project-card-skeleton'
import { ProjectsQueryError } from './projects-query-error'

const gridClassName = 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3'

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
      description="Create your first project to organize audio and video files for transcription."
      primaryAction={
        onCreateProject !== undefined ? (
          <Button type="button" onClick={onCreateProject}>
            <PlusIcon data-icon="inline-start" aria-hidden="true" />
            Create project
          </Button>
        ) : undefined
      }
    />
  )
}

interface ProjectsNoMatchProps {
  query: string
  onClearSearch: () => void
  onCreateProject?: (() => void) | undefined
}

function ProjectsNoMatch({
  query,
  onClearSearch,
  onCreateProject,
}: ProjectsNoMatchProps) {
  return (
    <AppState
      icon={<MagnifyingGlassIcon />}
      title="No matching projects"
      description={`No projects match "${query.trim()}". Try a different search or clear the filter.`}
      primaryAction={
        <Button type="button" onClick={onClearSearch}>
          Clear search
        </Button>
      }
      secondaryAction={
        onCreateProject !== undefined ? (
          <Button type="button" variant="outline" onClick={onCreateProject}>
            <PlusIcon data-icon="inline-start" aria-hidden="true" />
            Create project
          </Button>
        ) : undefined
      }
    />
  )
}

export interface ProjectsListProps {
  q: string
  data: ProjectListResponse | undefined
  error: Error | null
  isError: boolean
  isFetching: boolean
  isPending: boolean
  onRetry: () => void
  onPageChange: (cursor: string | null) => void
  onClearSearch: () => void
  onCreateProject?: (() => void) | undefined
  onEditProject?: ((project: Project) => void) | undefined
  onDeleteProject?: ((project: Project) => void) | undefined
}

export function ProjectsList({
  q,
  data,
  error,
  isError,
  isFetching,
  isPending,
  onRetry,
  onPageChange,
  onClearSearch,
  onCreateProject,
  onEditProject,
  onDeleteProject,
}: ProjectsListProps) {
  if (isPending) {
    return <ProjectsLoading />
  }

  if (isError || data === undefined) {
    return (
      <ProjectsQueryError
        title="Could not load projects"
        error={error ?? new Error('Could not load projects')}
        isRetrying={isFetching}
        onRetry={onRetry}
      />
    )
  }

  if (data.items.length === 0) {
    if (q.trim() !== '') {
      return (
        <ProjectsNoMatch
          query={q}
          onClearSearch={onClearSearch}
          onCreateProject={onCreateProject}
        />
      )
    }
    return <ProjectsEmpty onCreateProject={onCreateProject} />
  }

  return (
    <div className="flex flex-col gap-6">
      <ul className={gridClassName}>
        {data.items.map((project) => (
          <ProjectCard
            key={project.id}
            project={project}
            onEdit={onEditProject}
            onDelete={onDeleteProject}
          />
        ))}
      </ul>
      <nav
        aria-label="Projects pagination"
        className="flex items-center justify-end gap-2"
      >
        <Button
          type="button"
          variant="outline"
          disabled={data.prev_cursor === null}
          onClick={() => {
            if (data.prev_cursor !== null) {
              onPageChange(data.prev_cursor)
            }
          }}
        >
          <CaretLeftIcon data-icon="inline-start" aria-hidden="true" />
          Previous
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={data.next_cursor === null}
          onClick={() => {
            if (data.next_cursor !== null) {
              onPageChange(data.next_cursor)
            }
          }}
        >
          Next
          <CaretRightIcon data-icon="inline-end" aria-hidden="true" />
        </Button>
      </nav>
    </div>
  )
}
