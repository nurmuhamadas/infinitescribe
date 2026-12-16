import {
  FolderDashedIcon,
  MagnifyingGlassIcon,
  PlusIcon,
} from '@phosphor-icons/react'

import { AppState } from '@/components/common/app-state'
import { Button } from '@/components/ui/button'

import { ProjectCardSkeleton } from './project-card-skeleton'

interface ProjectsLoadingProps {
  gridClassName: string
}

export function ProjectsLoading({ gridClassName }: ProjectsLoadingProps) {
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

export function ProjectsEmpty({ onCreateProject }: ProjectsEmptyProps) {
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

export function ProjectsNoMatch({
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
