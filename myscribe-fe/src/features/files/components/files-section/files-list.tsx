import {
  ArrowClockwiseIcon,
  ArrowsLeftRightIcon,
  DownloadSimpleIcon,
  PencilSimpleIcon,
  TrashIcon,
  WarningCircleIcon,
  WaveformIcon,
} from '@phosphor-icons/react'

import {
  ActionsMenu,
  type ActionMenuItem,
} from '@/components/common/actions-menu'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useDraggable } from '@/lib/dnd'
import { cn } from '@/lib/utils'

import type { FileDragData, FileStatus, ProjectFile } from '../../types/file'
import {
  formatDuration,
  formatUploadedAt,
  getLanguageLabel,
  getStatusLabel,
} from '../../utils/file-format'

export interface FilesListProps {
  files: ProjectFile[]
  retryingFileId?: string | null | undefined
  onRetryFile?: ((fileId: string) => void) | undefined
  onDownload: (file: ProjectFile) => void
  onRename: (file: ProjectFile) => void
  onDelete: (file: ProjectFile) => void
  onMoveFile?: ((file: ProjectFile) => void) | undefined
  isDraggable?: boolean | undefined
  isDragDisabled?: boolean | undefined
  getFileFolderPath?: ((folderId: string | null) => string | null) | undefined
}

const STATUS_BADGE_CLASSES: Record<FileStatus, string> = {
  queued: 'border-border bg-muted/70 text-muted-foreground',
  processing: 'border-primary/25 bg-primary/10 text-primary',
  completed:
    'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  failed: 'border-destructive/25 bg-destructive/10 text-destructive',
}

const clampProgress = (percent: number): number => {
  if (!Number.isFinite(percent)) {
    return 0
  }
  return Math.max(0, Math.min(100, Math.round(percent)))
}

function FileStatusCell({ file }: { file: ProjectFile }) {
  const statusBadge = (
    <Badge variant="outline" className={STATUS_BADGE_CLASSES[file.status]}>
      {file.status === 'failed' ? (
        <WarningCircleIcon aria-hidden="true" />
      ) : null}
      {getStatusLabel(file.status)}
    </Badge>
  )

  if (file.status === 'processing') {
    const progress = clampProgress(file.progress_percent)
    return (
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          {statusBadge}
          <span className="text-xs font-medium text-primary tabular-nums">
            {progress}%
          </span>
        </div>
        <Progress
          value={progress}
          aria-label={`Transcription progress for ${file.name}`}
          className="w-28"
        />
      </div>
    )
  }

  if (file.status === 'failed') {
    return (
      <div className="flex flex-col gap-1">
        {statusBadge}
        {file.error_message ? (
          <span
            className="max-w-56 truncate text-xs text-destructive"
            title={file.error_message}
          >
            {file.error_message}
          </span>
        ) : null}
      </div>
    )
  }

  return statusBadge
}

interface FileRowCellsProps {
  file: ProjectFile
  relativePath: string | null
  retryingFileId: string | null
  onRetryFile?: ((fileId: string) => void) | undefined
  onDownload: (file: ProjectFile) => void
  onRename: (file: ProjectFile) => void
  onMoveFile?: ((file: ProjectFile) => void) | undefined
  onDelete: (file: ProjectFile) => void
}

function FileRowCells({
  file,
  relativePath,
  retryingFileId,
  onRetryFile,
  onDownload,
  onRename,
  onMoveFile,
  onDelete,
}: FileRowCellsProps) {
  return (
    <>
      <TableCell className="max-w-xs px-4 py-3 font-medium text-foreground">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground"
            aria-hidden="true"
          >
            <WaveformIcon className="size-4" />
          </span>
          <div className="flex min-w-0 flex-col">
            <span className="truncate" title={file.name}>
              {file.name}
            </span>
            {relativePath !== null ? (
              <span
                className="truncate text-xs font-normal text-muted-foreground"
                title={relativePath}
              >
                {relativePath}
              </span>
            ) : null}
          </div>
        </div>
      </TableCell>
      <TableCell className="px-4 py-3 text-muted-foreground tabular-nums">
        {formatUploadedAt(file.created_at)}
      </TableCell>
      <TableCell className="px-4 py-3 font-mono text-xs text-muted-foreground tabular-nums">
        {formatDuration(file.duration_seconds)}
      </TableCell>
      <TableCell className="px-4 py-3 text-muted-foreground">
        {getLanguageLabel(file.language)}
      </TableCell>
      <TableCell className="px-4 py-3">
        <span className="inline-flex items-center rounded-md border border-border/80 bg-muted/40 px-2 py-0.5 font-mono text-xs text-foreground">
          {file.model_name}
        </span>
      </TableCell>
      <TableCell className="px-4 py-3">
        <FileStatusCell file={file} />
      </TableCell>
      <TableCell className="px-4 py-3 text-right">
        <ActionsMenu
          ariaLabel={`Actions for ${file.name}`}
          items={[
            ...(file.status === 'failed' && onRetryFile !== undefined
              ? [
                  {
                    label: 'Retry',
                    icon: <ArrowClockwiseIcon aria-hidden="true" />,
                    disabled: retryingFileId === file.id,
                    onSelect: () => {
                      onRetryFile(file.id)
                    },
                  } satisfies ActionMenuItem,
                ]
              : []),
            {
              label: 'Download File',
              icon: <DownloadSimpleIcon aria-hidden="true" />,
              onSelect: () => {
                onDownload(file)
              },
            },
            {
              label: 'Rename File',
              icon: <PencilSimpleIcon aria-hidden="true" />,
              onSelect: () => {
                onRename(file)
              },
            },
            ...(onMoveFile !== undefined
              ? [
                  {
                    label: 'Move File',
                    icon: <ArrowsLeftRightIcon aria-hidden="true" />,
                    onSelect: () => {
                      onMoveFile(file)
                    },
                  } satisfies ActionMenuItem,
                ]
              : []),
            {
              label: 'Delete File',
              icon: <TrashIcon aria-hidden="true" />,
              variant: 'destructive',
              onSelect: () => {
                onDelete(file)
              },
            },
          ]}
        />
      </TableCell>
    </>
  )
}

interface DraggableFileRowProps extends FileRowCellsProps {
  disabled: boolean
}

function DraggableFileRow({ disabled, ...rowProps }: DraggableFileRowProps) {
  const draggable = useDraggable<FileDragData>({
    id: `file-${rowProps.file.id}`,
    data: { type: 'file', file: rowProps.file },
    disabled,
  })

  return (
    <TableRow
      {...draggable.attributes}
      {...draggable.listeners}
      className={cn(
        'transition-opacity duration-150',
        !disabled && 'cursor-grab active:cursor-grabbing',
        draggable.isDragging && 'opacity-50',
      )}
    >
      <FileRowCells {...rowProps} />
    </TableRow>
  )
}

export function FilesList({
  files,
  retryingFileId = null,
  onRetryFile,
  onDownload,
  onRename,
  onDelete,
  onMoveFile,
  isDraggable = false,
  isDragDisabled = false,
  getFileFolderPath,
}: FilesListProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/35 hover:bg-muted/35">
            <TableHead className="px-4 text-xs text-muted-foreground">
              Name
            </TableHead>
            <TableHead className="px-4 text-xs text-muted-foreground">
              Uploaded at
            </TableHead>
            <TableHead className="px-4 text-xs text-muted-foreground">
              Duration
            </TableHead>
            <TableHead className="px-4 text-xs text-muted-foreground">
              Language
            </TableHead>
            <TableHead className="px-4 text-xs text-muted-foreground">
              Model
            </TableHead>
            <TableHead className="px-4 text-xs text-muted-foreground">
              Status
            </TableHead>
            <TableHead className="w-12 px-4 text-right text-xs text-muted-foreground">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {files.map((file) => {
            const relativePath =
              getFileFolderPath !== undefined
                ? getFileFolderPath(file.folder_id)
                : null

            if (isDraggable) {
              return (
                <DraggableFileRow
                  key={file.id}
                  file={file}
                  relativePath={relativePath}
                  retryingFileId={retryingFileId}
                  onRetryFile={onRetryFile}
                  onDownload={onDownload}
                  onRename={onRename}
                  onMoveFile={onMoveFile}
                  onDelete={onDelete}
                  disabled={isDragDisabled}
                />
              )
            }

            return (
              <TableRow key={file.id}>
                <FileRowCells
                  file={file}
                  relativePath={relativePath}
                  retryingFileId={retryingFileId}
                  onRetryFile={onRetryFile}
                  onDownload={onDownload}
                  onRename={onRename}
                  onMoveFile={onMoveFile}
                  onDelete={onDelete}
                />
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
