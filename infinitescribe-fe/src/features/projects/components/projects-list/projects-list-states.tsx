import {
  FolderDashedIcon,
  MagnifyingGlassIcon,
  PlusIcon,
} from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'

import { AppState } from '@/components/common/app-state'
import { Button } from '@/components/ui/button'

import { ProjectCardSkeleton } from './project-card-skeleton'

interface ProjectsLoadingProps {
  gridClassName: string
}

export function ProjectsLoading({ gridClassName }: ProjectsLoadingProps) {
  const { t } = useTranslation()

  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-5">
      <span className="sr-only">{t('projects.loading')}</span>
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
  const { t } = useTranslation()

  return (
    <AppState
      icon={<FolderDashedIcon />}
      title={t('projects.empty.title')}
      description={t('projects.empty.description')}
      primaryAction={
        onCreateProject !== undefined ? (
          <Button type="button" onClick={onCreateProject}>
            <PlusIcon data-icon="inline-start" aria-hidden="true" />
            {t('projects.createProject')}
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
  const { t } = useTranslation()

  return (
    <AppState
      icon={<MagnifyingGlassIcon />}
      title={t('projects.noMatch.title')}
      description={t('projects.noMatch.description', { query: query.trim() })}
      primaryAction={
        <Button type="button" onClick={onClearSearch}>
          {t('common.clearSearch')}
        </Button>
      }
      secondaryAction={
        onCreateProject !== undefined ? (
          <Button type="button" variant="outline" onClick={onCreateProject}>
            <PlusIcon data-icon="inline-start" aria-hidden="true" />
            {t('projects.createProject')}
          </Button>
        ) : undefined
      }
    />
  )
}
