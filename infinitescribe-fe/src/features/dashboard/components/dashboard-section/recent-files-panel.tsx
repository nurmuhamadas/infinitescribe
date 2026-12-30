import type { MouseEvent } from 'react'
import { FolderSimpleIcon, WaveformIcon } from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'

import { AppState } from '@/components/common/app-state'
import { buttonVariants } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  FileStatusBadge,
  formatDuration,
  formatUploadedAt,
} from '@/features/files'
import { useLocale } from '@/providers'
import { shouldNavigateOnRowClick } from '@/utils/table-row'

import type { DashboardRecentFile } from '../../types/dashboard'

export interface RecentFilesPanelProps {
  files: DashboardRecentFile[]
}

export function RecentFilesPanel({ files }: RecentFilesPanelProps) {
  const { t } = useTranslation()
  const { locale } = useLocale()
  const navigate = useNavigate()

  const handleRowClick =
    (file: DashboardRecentFile) => (event: MouseEvent<HTMLTableRowElement>) => {
      if (!shouldNavigateOnRowClick(event)) {
        return
      }
      void navigate(`/projects/${file.project_id}/files/${file.id}`)
    }

  return (
    <div className="flex flex-col gap-3">
      <h2 className="font-heading text-base font-semibold tracking-tight text-foreground">
        {t('dashboard.recentFiles.title')}
      </h2>

      {files.length === 0 ? (
        <AppState
          icon={<WaveformIcon aria-hidden="true" />}
          title={t('dashboard.recentFiles.emptyTitle')}
          description={t('dashboard.recentFiles.emptyDescription')}
          primaryAction={
            <Link to="/projects" className={buttonVariants()}>
              <FolderSimpleIcon data-icon="inline-start" aria-hidden="true" />
              {t('common.openProjects')}
            </Link>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="px-4">
                  {t('dashboard.recentFiles.columns.file')}
                </TableHead>
                <TableHead className="px-4">
                  {t('dashboard.recentFiles.columns.project')}
                </TableHead>
                <TableHead className="px-4">
                  {t('dashboard.recentFiles.columns.duration')}
                </TableHead>
                <TableHead className="hidden px-4 sm:table-cell">
                  {t('dashboard.recentFiles.columns.uploaded')}
                </TableHead>
                <TableHead className="px-4 text-right">
                  {t('dashboard.recentFiles.columns.status')}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {files.map((file) => (
                <TableRow
                  key={file.id}
                  className="cursor-pointer"
                  onClick={handleRowClick(file)}
                >
                  <TableCell className="max-w-xs px-4 py-3 font-medium text-foreground">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground"
                        aria-hidden="true"
                      >
                        <WaveformIcon className="size-4" />
                      </span>
                      <Link
                        to={`/projects/${file.project_id}/files/${file.id}`}
                        className="truncate rounded-sm transition-colors hover:text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
                        title={file.name}
                      >
                        {file.name}
                      </Link>
                    </div>
                  </TableCell>
                  <TableCell className="max-w-48 px-4 py-3 text-muted-foreground">
                    <Link
                      to={`/projects/${file.project_id}`}
                      className="block truncate rounded-sm transition-colors hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
                      title={file.project_name}
                    >
                      {file.project_name}
                    </Link>
                  </TableCell>
                  <TableCell className="px-4 py-3 font-mono text-xs text-muted-foreground tabular-nums">
                    {formatDuration(file.duration_seconds)}
                  </TableCell>
                  <TableCell className="hidden px-4 py-3 text-muted-foreground tabular-nums sm:table-cell">
                    {formatUploadedAt(file.created_at, locale)}
                  </TableCell>
                  <TableCell className="px-4 py-3 text-right">
                    <FileStatusBadge status={file.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
