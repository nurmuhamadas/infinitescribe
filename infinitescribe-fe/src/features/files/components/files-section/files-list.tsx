import type { MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { shouldNavigateOnRowClick } from '@/utils/table-row'

import type { ProjectFile } from '../../types/file'
import { DraggableFileRow } from './draggable-file-row'
import { FileRowCells } from './file-row-cells'

export interface FilesListProps {
  files: ProjectFile[]
  retryingFileId?: string | null | undefined
  onRetryFile?: ((fileId: string) => void) | undefined
  onExport?: ((file: ProjectFile) => void) | undefined
  onDownload: (file: ProjectFile) => void
  onRename: (file: ProjectFile) => void
  onDelete: (file: ProjectFile) => void
  onMoveFile?: ((file: ProjectFile) => void) | undefined
  isDraggable?: boolean | undefined
  isDragDisabled?: boolean | undefined
  getFileFolderPath?: ((folderId: string | null) => string | null) | undefined
}

export function FilesList({
  files,
  retryingFileId = null,
  onRetryFile,
  onExport,
  onDownload,
  onRename,
  onDelete,
  onMoveFile,
  isDraggable = false,
  isDragDisabled = false,
  getFileFolderPath,
}: FilesListProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()

  const handleRowClick =
    (file: ProjectFile) => (event: MouseEvent<HTMLTableRowElement>) => {
      if (!shouldNavigateOnRowClick(event)) {
        return
      }
      void navigate(`/projects/${file.project_id}/files/${file.id}`)
    }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/35 hover:bg-muted/35">
            <TableHead className="px-4 text-xs text-muted-foreground">
              {t('files.columns.name')}
            </TableHead>
            <TableHead className="px-4 text-xs text-muted-foreground">
              {t('files.columns.uploadedAt')}
            </TableHead>
            <TableHead className="px-4 text-xs text-muted-foreground">
              {t('files.columns.duration')}
            </TableHead>
            <TableHead className="px-4 text-xs text-muted-foreground">
              {t('files.columns.language')}
            </TableHead>
            <TableHead className="px-4 text-xs text-muted-foreground">
              {t('files.columns.model')}
            </TableHead>
            <TableHead className="px-4 text-xs text-muted-foreground">
              {t('files.columns.status')}
            </TableHead>
            <TableHead className="w-12 px-4 text-right text-xs text-muted-foreground">
              <span className="sr-only">{t('files.columns.actions')}</span>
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
                  onExport={onExport}
                  onDownload={onDownload}
                  onRename={onRename}
                  onMoveFile={onMoveFile}
                  onDelete={onDelete}
                  disabled={isDragDisabled}
                  onRowClick={handleRowClick(file)}
                />
              )
            }

            return (
              <TableRow
                key={file.id}
                className="cursor-pointer"
                onClick={handleRowClick(file)}
              >
                <FileRowCells
                  file={file}
                  relativePath={relativePath}
                  retryingFileId={retryingFileId}
                  onRetryFile={onRetryFile}
                  onExport={onExport}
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
