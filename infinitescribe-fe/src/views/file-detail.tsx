import { useMemo } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router'

import { NotFound } from '@/components/layout'
import {
  FileDetail,
  type FileDetailBreadcrumbItem,
  useFileDetail,
} from '@/features/files'
import {
  getFolderPath,
  projectsQueryKey,
  useProject,
  useProjectFolderTree,
} from '@/features/projects'

function FileDetailRouteContent({
  projectId,
  fileId,
}: {
  projectId: string
  fileId: string
}) {
  const queryClient = useQueryClient()
  const { data: file } = useFileDetail(projectId, fileId, {
    refetchOnMount: false,
    retryOnMount: false,
  })
  const { data: project } = useProject(projectId)
  const { ancestors } = useProjectFolderTree(
    projectId,
    file?.folder_id ?? null,
    { refetchOnMount: true },
  )

  const folderAncestors = useMemo<FileDetailBreadcrumbItem[]>(
    () =>
      ancestors.map((folder) => ({
        id: folder.id,
        label: folder.name,
        to: getFolderPath(projectId, folder.id),
      })),
    [ancestors, projectId],
  )

  return (
    <FileDetail
      key={fileId}
      projectId={projectId}
      fileId={fileId}
      projectName={project?.name}
      folderAncestors={folderAncestors}
      onFileDeleted={() =>
        queryClient.invalidateQueries({ queryKey: projectsQueryKey })
      }
    />
  )
}

export function FileDetailView() {
  const { t } = useTranslation()
  const { projectId, fileId } = useParams<{
    projectId: string
    fileId: string
  }>()

  if (projectId === undefined || fileId === undefined) {
    return (
      <NotFound
        title={t('files.detail.notFoundTitle')}
        description={t('files.detail.notFoundDescription')}
      />
    )
  }

  return <FileDetailRouteContent projectId={projectId} fileId={fileId} />
}
