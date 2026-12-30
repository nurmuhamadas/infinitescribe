import {
  ArrowClockwiseIcon,
  ArrowRightIcon,
  ArrowsLeftRightIcon,
  DownloadSimpleIcon,
  ExportIcon,
  PencilSimpleIcon,
  TrashIcon,
  WaveformIcon,
} from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'

import {
  ActionsMenu,
  type ActionMenuItem,
} from '@/components/common/actions-menu'
import { TableCell } from '@/components/ui/table'

import type { ProjectFile } from '../../types/file'
import {
  formatDuration,
  formatUploadedAt,
  getLanguageLabel,
} from '../../utils/file-format'
import { FileStatusCell } from './file-status-cell'

export interface FileRowCellsProps {
  file: ProjectFile
  relativePath: string | null
  retryingFileId: string | null
  onRetryFile?: ((fileId: string) => void) | undefined
  onExport?: ((file: ProjectFile) => void) | undefined
  onDownload: (file: ProjectFile) => void
  onRename: (file: ProjectFile) => void
  onMoveFile?: ((file: ProjectFile) => void) | undefined
  onDelete: (file: ProjectFile) => void
}

export function FileRowCells({
  file,
  relativePath,
  retryingFileId,
  onRetryFile,
  onExport,
  onDownload,
  onRename,
  onMoveFile,
  onDelete,
}: FileRowCellsProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const fileDetailPath = `/projects/${file.project_id}/files/${file.id}`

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
            <Link
              to={fileDetailPath}
              className="truncate rounded-sm transition-colors hover:text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
              title={file.name}
            >
              {file.name}
            </Link>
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
          ariaLabel={t('common.actionsFor', { name: file.name })}
          items={[
            {
              label: t('files.actions.open'),
              icon: <ArrowRightIcon aria-hidden="true" />,
              onSelect: () => {
                void navigate(fileDetailPath)
              },
            },
            ...(file.status === 'failed' && onRetryFile !== undefined
              ? [
                  {
                    label: t('common.retry'),
                    icon: <ArrowClockwiseIcon aria-hidden="true" />,
                    disabled: retryingFileId === file.id,
                    onSelect: () => {
                      onRetryFile(file.id)
                    },
                  } satisfies ActionMenuItem,
                ]
              : []),
            ...(file.status === 'completed' && onExport !== undefined
              ? [
                  {
                    label: t('files.actions.exportTranscript'),
                    icon: <ExportIcon aria-hidden="true" />,
                    onSelect: () => {
                      onExport(file)
                    },
                  } satisfies ActionMenuItem,
                ]
              : []),
            {
              label: t('files.actions.download'),
              icon: <DownloadSimpleIcon aria-hidden="true" />,
              onSelect: () => {
                onDownload(file)
              },
            },
            {
              label: t('files.actions.rename'),
              icon: <PencilSimpleIcon aria-hidden="true" />,
              onSelect: () => {
                onRename(file)
              },
            },
            ...(onMoveFile !== undefined
              ? [
                  {
                    label: t('files.actions.move'),
                    icon: <ArrowsLeftRightIcon aria-hidden="true" />,
                    onSelect: () => {
                      onMoveFile(file)
                    },
                  } satisfies ActionMenuItem,
                ]
              : []),
            {
              label: t('files.actions.delete'),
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
