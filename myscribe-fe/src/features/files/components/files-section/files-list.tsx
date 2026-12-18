import { WaveformIcon } from '@phosphor-icons/react'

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
                <span
                  className={cn(
                    'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium',
                    STATUS_BADGE_CLASSES[file.status],
                  )}
                >
                  {getStatusLabel(file.status)}
                </span>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
