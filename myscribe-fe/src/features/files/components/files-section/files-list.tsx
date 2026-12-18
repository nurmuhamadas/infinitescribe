import {
  ArrowClockwiseIcon,
  WarningCircleIcon,
  WaveformIcon,
} from '@phosphor-icons/react'

import { ActionsMenu } from '@/components/common/actions-menu'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'

import type { FileStatus, ProjectFile } from '../../types/file'
import {
  formatDuration,
  formatUploadedAt,
  getLanguageLabel,
  getStatusLabel,
} from '../../utils/file-format'

interface FilesListProps {
  files: ProjectFile[]
  retryingFileId?: string | null | undefined
  onRetryFile?: ((fileId: string) => void) | undefined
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
  if (file.status === 'processing') {
    const progress = clampProgress(file.progress_percent)
    return (
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium',
              STATUS_BADGE_CLASSES.processing,
            )}
          >
            {getStatusLabel(file.status)}
          </span>
          <span className="text-xs font-medium text-primary tabular-nums">
            {progress}%
          </span>
        </div>
        <div
          role="progressbar"
          aria-label={`Transcription progress for ${file.name}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          className="h-1.5 w-28 overflow-hidden rounded-full bg-primary/15"
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-300"
            style={{ width: `${String(progress)}%` }}
          />
        </div>
      </div>
    )
  }

  if (file.status === 'failed') {
    return (
      <div className="flex flex-col gap-1">
        <span
          className={cn(
            'inline-flex w-fit items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium',
            STATUS_BADGE_CLASSES.failed,
          )}
        >
          <WarningCircleIcon className="size-3.5 shrink-0" aria-hidden="true" />
          {getStatusLabel(file.status)}
        </span>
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

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium',
        STATUS_BADGE_CLASSES[file.status],
      )}
    >
      {getStatusLabel(file.status)}
    </span>
  )
}

export function FilesList({
  files,
  retryingFileId = null,
  onRetryFile,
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
            <TableHead className="w-12 px-2">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {files.map((file) => (
            <TableRow key={file.id}>
              <TableCell className="max-w-xs px-4 py-3 font-medium text-foreground">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground"
                    aria-hidden="true"
                  >
                    <WaveformIcon className="size-4" />
                  </span>
                  <span className="truncate" title={file.name}>
                    {file.name}
                  </span>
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
              <TableCell className="px-2 py-3 text-right">
                {file.status === 'failed' && onRetryFile !== undefined ? (
                  <ActionsMenu
                    ariaLabel={`Actions for ${file.name}`}
                    items={[
                      {
                        label: 'Retry',
                        icon: <ArrowClockwiseIcon aria-hidden="true" />,
                        disabled: retryingFileId === file.id,
                        onSelect: () => {
                          onRetryFile(file.id)
                        },
                      },
                    ]}
                  />
                ) : null}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
