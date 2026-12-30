import { useMemo, useRef, useState } from 'react'
import { ArrowClockwiseIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import { AppState } from '@/components/common/app-state'
import { InlineAlert } from '@/components/common/inline-alert'
import { NotFound } from '@/components/layout'
import { Button } from '@/components/ui/button'
import { ApiError } from '@/lib/http-client'
import { i18n } from '@/lib/i18n'
import { mapApiMutationError, resolveApiErrorMessage } from '@/utils/api-error'

import { downloadFile } from '../../api/download-file'
import { getFileAudioUrl } from '../../api/fetch-file-detail'
import { useFileDetail } from '../../hooks/use-file-detail'
import { useFileEvents } from '../../hooks/use-file-events'
import { useRetryFile } from '../../hooks/use-retry-file'
import { findActiveSegmentId } from '../../utils/segment-sync'
import { DeleteFileDialog } from '../delete-file-dialog'
import { ExportTranscriptDialog } from '../export-transcript-dialog'
import { RenameFileDialog } from '../rename-file-dialog'
import {
  FileAudioPlayer,
  type FileAudioPlayerHandle,
} from './file-audio-player'
import {
  FileDetailBreadcrumb,
  type FileDetailBreadcrumbItem,
} from './file-detail-breadcrumb'
import { FileDetailHeader } from './file-detail-header'
import { FileDetailLoading } from './file-detail-loading'
import { FileTranscriptPanel } from './file-transcript-panel'

export interface FileDetailProps {
  projectId: string
  fileId: string
  projectName?: string | undefined
  folderAncestors?: readonly FileDetailBreadcrumbItem[] | undefined
  onFileDeleted?: (() => Promise<void> | void) | undefined
}

const getRetryErrorMessage = (error: unknown): string =>
  mapApiMutationError(
    error,
    (apiError) =>
      resolveApiErrorMessage(apiError.body) ?? i18n.t('files.retryFallback'),
  )

export function FileDetail({
  projectId,
  fileId,
  projectName,
  folderAncestors,
  onFileDeleted,
}: FileDetailProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const audioPlayerRef = useRef<FileAudioPlayerHandle>(null)
  const [isExportOpen, setIsExportOpen] = useState(false)
  const [isRenameOpen, setIsRenameOpen] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [currentTimeSeconds, setCurrentTimeSeconds] = useState(0)

  useFileEvents(projectId)

  const {
    data: file,
    error,
    isError,
    isFetching,
    isPending,
    refetch,
  } = useFileDetail(projectId, fileId)

  const retryMutation = useRetryFile(projectId)

  const activeSegmentId = useMemo(() => {
    if (file?.status !== 'completed') {
      return null
    }
    return findActiveSegmentId(file.segments, currentTimeSeconds)
  }, [file, currentTimeSeconds])

  if (isPending) {
    return <FileDetailLoading />
  }

  if (isError) {
    if (error instanceof ApiError && error.status === 404) {
      return (
        <NotFound
          title={t('files.detail.notFoundTitle')}
          description={t('files.detail.notFoundDescription')}
        />
      )
    }

    return (
      <div className="mx-auto w-full max-w-5xl px-6 py-8">
        <AppState
          role="alert"
          icon={<WarningCircleIcon className="size-5 text-destructive" />}
          title={t('files.detail.loadErrorTitle')}
          description={t('files.detail.loadErrorDescription')}
          primaryAction={
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                void refetch()
              }}
              disabled={isFetching}
            >
              <ArrowClockwiseIcon data-icon="inline-start" aria-hidden="true" />
              {t('common.tryAgain')}
            </Button>
          }
        />
      </div>
    )
  }

  const parentHref =
    file.folder_id !== null
      ? `/projects/${projectId}/folders/${file.folder_id}`
      : `/projects/${projectId}`

  const handleRetry = () => {
    retryMutation.mutate(file.id)
  }

  const handleDownload = () => {
    downloadFile(projectId, file.id, file.name)
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-6 pt-8 pb-28">
      <FileDetailBreadcrumb
        projectId={projectId}
        projectName={projectName}
        folderAncestors={folderAncestors}
        fileName={file.name}
      />

      <FileDetailHeader
        file={file}
        isRetrying={retryMutation.isPending}
        onRetry={handleRetry}
        onExport={() => {
          setIsExportOpen(true)
        }}
        onDownload={handleDownload}
        onRename={() => {
          setIsRenameOpen(true)
        }}
        onDelete={() => {
          setIsDeleteOpen(true)
        }}
      />

      {retryMutation.isError ? (
        <InlineAlert
          variant="destructive"
          title={t('files.detail.retryErrorTitle')}
          description={getRetryErrorMessage(retryMutation.error)}
        />
      ) : null}

      <FileTranscriptPanel
        file={file}
        activeSegmentId={activeSegmentId}
        isRetrying={retryMutation.isPending}
        onRetry={handleRetry}
        onSeekSegment={(startSeconds) => {
          audioPlayerRef.current?.seekAndPlay(startSeconds)
        }}
      />

      <FileAudioPlayer
        ref={audioPlayerRef}
        key={file.id}
        audioUrl={getFileAudioUrl(projectId, file.id)}
        fileName={file.name}
        durationSeconds={file.duration_seconds}
        onTimeChange={setCurrentTimeSeconds}
      />

      <ExportTranscriptDialog
        projectId={projectId}
        file={file}
        open={isExportOpen}
        onOpenChange={setIsExportOpen}
      />

      <RenameFileDialog
        projectId={projectId}
        folderId={file.folder_id}
        file={file}
        open={isRenameOpen}
        onOpenChange={setIsRenameOpen}
      />

      <DeleteFileDialog
        projectId={projectId}
        folderId={file.folder_id}
        file={file}
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        onFileDeleted={async () => {
          await onFileDeleted?.()
          void navigate(parentHref)
        }}
      />
    </div>
  )
}
