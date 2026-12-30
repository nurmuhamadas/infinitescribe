import { useTranslation } from 'react-i18next'

import { Progress } from '@/components/ui/progress'

import type { ProjectFile } from '../../types/file'
import { clampProgress, resolveFileErrorMessage } from '../../utils/file-format'
import { FileStatusBadge } from '../file-status-badge'

export interface FileStatusCellProps {
  file: ProjectFile
}

export function FileStatusCell({ file }: FileStatusCellProps) {
  const { t } = useTranslation()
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
          aria-label={t('files.progressAriaLabel', { name: file.name })}
          className="w-28"
        />
      </div>
    )
  }

  if (file.status === 'failed') {
    const errorMessage = resolveFileErrorMessage(file)
    return (
      <div className="flex flex-col gap-1">
        {statusBadge}
        {errorMessage !== null ? (
          <span
            className="max-w-56 truncate text-xs text-destructive"
            title={errorMessage}
          >
            {errorMessage}
          </span>
        ) : null}
      </div>
    )
  }

  return statusBadge
}
