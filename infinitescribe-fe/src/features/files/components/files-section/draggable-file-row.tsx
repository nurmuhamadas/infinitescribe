import { TableRow } from '@/components/ui/table'
import { useDraggable } from '@/lib/dnd'
import { cn } from '@/lib/utils'

import type { FileDragData } from '../../types/file'
import { FileRowCells, type FileRowCellsProps } from './file-row-cells'

export interface DraggableFileRowProps extends FileRowCellsProps {
  disabled: boolean
}

export function DraggableFileRow({
  disabled,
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
      className={cn(
        'transition-opacity duration-150',
        !disabled && 'cursor-grab active:cursor-grabbing',
        draggable.isDragging && 'opacity-50',
      )}
    >
      <FileRowCells {...rowProps} />
    </TableRow>
  )
}
