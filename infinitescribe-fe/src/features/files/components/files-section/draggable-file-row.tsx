import type { MouseEvent } from 'react'

import { TableRow } from '@/components/ui/table'
import { useDraggable } from '@/lib/dnd'
import { cn } from '@/lib/utils'

import type { FileDragData } from '../../types/file'
import { FileRowCells, type FileRowCellsProps } from './file-row-cells'

export interface DraggableFileRowProps extends FileRowCellsProps {
  disabled: boolean
  onRowClick: (event: MouseEvent<HTMLTableRowElement>) => void
}

export function DraggableFileRow({
  disabled,
  onRowClick,
  ...rowProps
}: DraggableFileRowProps) {
  const draggable = useDraggable<FileDragData>({
    id: `file-${rowProps.file.id}`,
    data: { type: 'file', file: rowProps.file },
    disabled,
  })

  return (
    <TableRow
      data-tour="project-file-row"
      {...draggable.attributes}
      {...draggable.listeners}
      onClick={onRowClick}
      className={cn(
        'cursor-pointer transition-opacity duration-150',
        !disabled && 'active:cursor-grabbing',
        draggable.isDragging && 'opacity-50',
      )}
    >
      <FileRowCells {...rowProps} />
    </TableRow>
  )
}
