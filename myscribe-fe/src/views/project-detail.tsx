import { useParams } from 'react-router'

import { NotFound } from '@/components/layout'
import { ProjectDetail } from '@/features/projects'

export function ProjectDetailView() {
  const { projectId, folderId } = useParams<{
    projectId: string
    folderId?: string
  }>()

  if (projectId === undefined) {
    return (
      <NotFound
        title="Project not found"
        description="This project doesn’t exist or may have been deleted."
      />
    )
  }

  return <ProjectDetail projectId={projectId} folderId={folderId} />
}
