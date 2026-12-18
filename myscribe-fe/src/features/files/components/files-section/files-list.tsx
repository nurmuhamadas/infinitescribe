import { WaveformIcon } from '@phosphor-icons/react'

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
}

const STATUS_BADGE_CLASSES: Record<FileStatus, string> = {
  queued: 'border-border bg-muted/70 text-muted-foreground',
  processing: 'border-primary/25 bg-primary/10 text-primary',
  completed:
    'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  failed: 'border-destructive/25 bg-destructive/10 text-destructive',
}

export function FilesList({ files }: FilesListProps) {
  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-card">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-border/80 bg-muted/35 text-xs font-medium text-muted-foreground">
            <th scope="col" className="px-4 py-2.5 font-medium">
              Name
            </th>
            <th scope="col" className="px-4 py-2.5 font-medium">
              Uploaded at
            </th>
            <th scope="col" className="px-4 py-2.5 font-medium">
              Duration
            </th>
            <th scope="col" className="px-4 py-2.5 font-medium">
              Language
            </th>
            <th scope="col" className="px-4 py-2.5 font-medium">
              Model
            </th>
            <th scope="col" className="px-4 py-2.5 font-medium">
              Status
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/70">
          {files.map((file) => (
            <tr key={file.id} className="transition-colors hover:bg-muted/25">
              <td className="max-w-xs px-4 py-3 font-medium text-foreground">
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
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-muted-foreground tabular-nums">
                {formatUploadedAt(file.created_at)}
              </td>
              <td className="px-4 py-3 font-mono text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                {formatDuration(file.duration_seconds)}
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                {getLanguageLabel(file.language)}
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                <span className="inline-flex items-center rounded-md border border-border/80 bg-muted/40 px-2 py-0.5 font-mono text-xs text-foreground">
                  {file.model_name}
                </span>
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                <span
                  className={cn(
                    'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium',
                    STATUS_BADGE_CLASSES[file.status],
                  )}
                >
                  {getStatusLabel(file.status)}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
