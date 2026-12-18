import { WarningCircleIcon } from '@phosphor-icons/react'

import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'

import type { FileStatus, ProjectFile } from '../../types/file'
import { getStatusLabel } from '../../utils/file-format'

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

export interface FileStatusCellProps {
  file: ProjectFile
}

export function FileStatusCell({ file }: FileStatusCellProps) {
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
