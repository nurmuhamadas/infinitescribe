import { FolderSimpleIcon } from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { getDropTargetClassName, useDraggable, useDroppable } from '@/lib/dnd'
import { cn } from '@/lib/utils'

import {
  useFolderDrag,
  type FolderDragData,
  type FolderDropData,
} from '../../context/folder-drag-context'
import { MAX_FOLDER_DEPTH, type FolderTreeNode } from '../../types/folder'
import { formatFolderCount, getFolderPath } from '../../utils/folder-tree'
import { FolderActionsMenu } from '../folder-actions-menu'

interface FolderCardProps {
  projectId: string
  node: FolderTreeNode
  relativePath?: string | null | undefined
}

export function FolderCard({ projectId, node, relativePath }: FolderCardProps) {
  // Subscribe to i18n language changes so formatFolderCount re-renders live.
  useTranslation()
  const { folder, depth, children } = node
  const canNest = depth < MAX_FOLDER_DEPTH
  const { isPendingMove } = useFolderDrag()
  const draggable = useDraggable<FolderDragData>({
    id: folder.id,
    data: { type: 'folder', folder },
    disabled: isPendingMove,
  })
  const droppable = useDroppable<FolderDropData>({
    id: `card-${folder.id}`,
    data: { targetParentId: folder.id, targetDepth: depth },
  })

  return (
    <li className="relative" data-tour="project-folder-card">
      <Link
        to={getFolderPath(projectId, folder.id)}
        {...draggable.attributes}
        {...draggable.listeners}
        {...(!draggable.isDragging ? droppable.attributes : {})}
        {...droppable.listeners}
        className={cn(
          'group flex h-full flex-col rounded-xl transition-opacity duration-150 focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none',
          draggable.isDragging
            ? 'opacity-50'
            : getDropTargetClassName(droppable.dropState),
        )}
      >
        <span
          aria-hidden="true"
          className="-mb-px ml-0.5 h-2 w-12 rounded-t-md border-x border-t border-border bg-muted/65 transition-colors duration-150 group-hover:border-primary/45 group-hover:bg-primary/9"
        />
        <article className="flex flex-1 flex-col rounded-xl rounded-tl-none border border-border bg-card p-4 text-card-foreground transition-colors duration-150 group-hover:border-primary/45">
          <div className="flex items-start justify-between gap-3 pr-9">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-muted/50 text-muted-foreground transition-colors duration-150 group-hover:border-primary/20 group-hover:bg-primary/8 group-hover:text-primary">
              <FolderSimpleIcon
                weight="duotone"
                className="size-4.5"
                aria-hidden="true"
              />
            </span>
          </div>

          <h3 className="mt-3.5 truncate font-heading text-[15px] font-semibold tracking-tight text-foreground transition-colors duration-150 group-hover:text-primary">
            {folder.name}
          </h3>
          {relativePath !== undefined && relativePath !== null ? (
            <p
              className="mt-1 truncate text-xs text-muted-foreground"
              title={relativePath}
            >
              {relativePath}
            </p>
          ) : null}

          <div className="mt-auto flex items-center gap-3 border-t border-border/70 pt-3 text-xs text-muted-foreground tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <FolderSimpleIcon className="size-3.5" aria-hidden="true" />
              {formatFolderCount(children.length)}
            </span>
          </div>
        </article>
      </Link>

      <FolderActionsMenu
        folder={folder}
        canNest={canNest}
        triggerSize="icon-sm"
        triggerClassName="absolute top-5 right-3 z-10 text-muted-foreground hover:text-foreground"
      />
    </li>
  )
}
