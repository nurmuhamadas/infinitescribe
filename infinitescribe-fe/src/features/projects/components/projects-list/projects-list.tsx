import { useTranslation } from 'react-i18next'

import type { Project, ProjectListResponse } from '../../types/project'
import { ProjectsQueryError } from '../projects-query-error'
import { ProjectCard } from './project-card'
import {
  ProjectsEmpty,
  ProjectsLoading,
  ProjectsNoMatch,
} from './projects-list-states'
import { ProjectsPagination } from './projects-pagination'

const gridClassName = 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3'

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
  const { t } = useTranslation()

  if (isPending) {
    return <ProjectsLoading gridClassName={gridClassName} />
  }

  if (isError || data === undefined) {
    return (
      <ProjectsQueryError
        title={t('projects.loadError')}
        error={error ?? new Error(t('projects.loadError'))}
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
      <ProjectsPagination
        prevCursor={data.prev_cursor}
        nextCursor={data.next_cursor}
        onPageChange={onPageChange}
      />
    </div>
  )
}
