import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router'

import { NotFound } from '@/components/layout'
import { ProjectDetail } from '@/features/projects'

export function ProjectDetailView() {
  const { t } = useTranslation()
  const { projectId, folderId } = useParams<{
    projectId: string
    folderId?: string
  }>()

  if (projectId === undefined) {
    return (
      <NotFound
        title={t('projects.notFound.title')}
        description={t('projects.notFound.description')}
      />
    )
  }

  return <ProjectDetail projectId={projectId} folderId={folderId} />
}
