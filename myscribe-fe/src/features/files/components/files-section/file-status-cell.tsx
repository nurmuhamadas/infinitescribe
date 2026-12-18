import { Progress } from '@/components/ui/progress'

import type { ProjectFile } from '../../types/file'
import { clampProgress } from '../../utils/file-format'
import { FileStatusBadge } from '../file-status-badge'

export interface FileStatusCellProps {
  file: ProjectFile
}

export function FileStatusCell({ file }: FileStatusCellProps) {
  const statusBadge = <FileStatusBadge status={file.status} />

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
