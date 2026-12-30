import { useState } from 'react'
import {
  ArrowClockwiseIcon,
  UploadSimpleIcon,
  WarningCircleIcon,
  WaveformIcon,
} from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'

import { AppState } from '@/components/common/app-state'
import { InlineAlert } from '@/components/common/inline-alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { mapApiMutationError, resolveApiErrorMessage } from '@/utils/api-error'

import { downloadFile } from '../../api/download-file'
import { useFileEvents } from '../../hooks/use-file-events'
import { useFiles } from '../../hooks/use-files'
import { useRetryFile } from '../../hooks/use-retry-file'
import type { ProjectFile } from '../../types/file'
import { DeleteFileDialog } from '../delete-file-dialog'
import { ExportTranscriptDialog } from '../export-transcript-dialog'
import { RenameFileDialog } from '../rename-file-dialog'
import { UploadFileDialog } from '../upload-file-dialog/upload-file-dialog'
import { FilesList } from './files-list'

export interface FilesSectionProps {
  projectId: string
  activeFolderId: string | null
  activeFolderName?: string | null | undefined
  searchQuery?: string | undefined
  onFileUploaded?: (() => Promise<void> | void) | undefined
  onFileDeleted?: (() => Promise<void> | void) | undefined
  onMoveFile?: ((file: ProjectFile) => void) | undefined
  isDraggable?: boolean | undefined
  isDragDisabled?: boolean | undefined
  getFileFolderPath?: ((folderId: string | null) => string | null) | undefined
}

export function FilesSection({
  projectId,
  activeFolderId,
  activeFolderName = null,
  searchQuery = '',
  onFileUploaded,
  onFileDeleted,
  onMoveFile,
  isDraggable = false,
  isDragDisabled = false,
  getFileFolderPath,
}: FilesSectionProps) {
  const { t } = useTranslation()
  const [isUploadOpen, setIsUploadOpen] = useState(false)
  const [exportingFile, setExportingFile] = useState<ProjectFile | null>(null)
  const [renamingFile, setRenamingFile] = useState<ProjectFile | null>(null)
  const [deletingFile, setDeletingFile] = useState<ProjectFile | null>(null)
  const trimmedQuery = searchQuery.trim()
  const isSearching = trimmedQuery !== ''
  useFileEvents(projectId)
  const retryMutation = useRetryFile(projectId)
  const {
    data: files,
    isPending,
    isError,
    isFetching,
    refetch,
  } = useFiles(projectId, activeFolderId, trimmedQuery)

  const handleRetryFile = (fileId: string) => {
    retryMutation.reset()
    retryMutation.mutate(fileId)
  }

  const retryErrorMessage = retryMutation.isError
    ? mapApiMutationError(
        retryMutation.error,
        (apiError) =>
          resolveApiErrorMessage(apiError.body) ?? t('files.retryFallback'),
        { preferServerDetail: true },
      )
    : null

  if (isSearching && !isPending && !isError && files.length === 0) {
    return null
  }

  const fileCount = files?.length

  return (
    <section
      aria-labelledby="contents-files-heading"
      className="flex flex-col gap-3"
    >
      <div className="flex items-center justify-between gap-2">
        <h2
          id="contents-files-heading"
          className="font-heading text-sm font-semibold tracking-tight text-foreground"
        >
          {t('files.heading')}
          {fileCount !== undefined ? (
            <>
              {' '}
              <span className="font-normal text-muted-foreground tabular-nums">
                ({fileCount})
              </span>
            </>
          ) : null}
        </h2>
        <Button
          type="button"
          size="sm"
          onClick={() => {
            setIsUploadOpen(true)
          }}
        >
          <UploadSimpleIcon data-icon="inline-start" aria-hidden="true" />
          {t('files.uploadFile')}
        </Button>
      </div>

      {retryErrorMessage !== null ? (
        <InlineAlert variant="destructive" title={retryErrorMessage} />
      ) : null}

      {isPending ? (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col gap-2 rounded-xl border border-border bg-card p-4"
        >
          <span className="sr-only">{t('files.loading')}</span>
          <Skeleton className="h-9 w-full" aria-hidden="true" />
          <Skeleton className="h-9 w-full" aria-hidden="true" />
          <Skeleton className="h-9 w-full" aria-hidden="true" />
        </div>
      ) : isError ? (
        <AppState
          role="alert"
          icon={<WarningCircleIcon weight="duotone" />}
          title={t('files.loadError')}
          description={t('files.loadErrorDescription')}
          primaryAction={
            <Button
              type="button"
              variant="outline"
              disabled={isFetching}
              onClick={() => {
                void refetch()
              }}
            >
              <ArrowClockwiseIcon data-icon="inline-start" aria-hidden="true" />
              {t('common.retry')}
            </Button>
          }
          className="border-dashed bg-muted/25 py-10"
        />
      ) : files.length > 0 ? (
        <FilesList
          files={files}
          retryingFileId={
            retryMutation.isPending ? retryMutation.variables : null
          }
          onRetryFile={handleRetryFile}
          onExport={(file) => {
            setExportingFile(file)
          }}
          onDownload={(file) => {
            downloadFile(projectId, file.id, file.name)
          }}
          onRename={(file) => {
            setRenamingFile(file)
          }}
          onDelete={(file) => {
            setDeletingFile(file)
          }}
          onMoveFile={onMoveFile}
          isDraggable={isDraggable}
          isDragDisabled={isDragDisabled}
          getFileFolderPath={isSearching ? getFileFolderPath : undefined}
        />
      ) : (
        <AppState
          icon={<WaveformIcon weight="duotone" />}
          title={
            activeFolderName !== null
              ? t('files.emptyInFolderTitle', { name: activeFolderName })
              : t('files.emptyTitle')
          }
          description={
            activeFolderName !== null
              ? t('files.emptyInFolderDescription')
              : t('files.emptyDescription')
          }
          className="border-dashed bg-muted/25 py-12"
        />
      )}

      <UploadFileDialog
        open={isUploadOpen}
        onOpenChange={setIsUploadOpen}
        projectId={projectId}
        activeFolderId={activeFolderId}
        activeFolderName={activeFolderName}
        onFileUploaded={onFileUploaded}
      />

      <ExportTranscriptDialog
        open={exportingFile !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setExportingFile(null)
          }
        }}
        projectId={projectId}
        file={exportingFile}
      />

      <RenameFileDialog
        open={renamingFile !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setRenamingFile(null)
          }
        }}
        projectId={projectId}
        folderId={activeFolderId}
        file={renamingFile}
      />

      <DeleteFileDialog
        open={deletingFile !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setDeletingFile(null)
          }
        }}
        projectId={projectId}
        folderId={activeFolderId}
        file={deletingFile}
        onFileDeleted={onFileDeleted}
      />
    </section>
  )
}
