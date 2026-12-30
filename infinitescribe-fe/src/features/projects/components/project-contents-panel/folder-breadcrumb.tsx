import { CaretRightIcon, StackSimpleIcon } from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { getDropTargetClassName, useDroppable } from '@/lib/dnd'
import { cn } from '@/lib/utils'

import type { FolderDropData } from '../../context/folder-drag-context'
import type { Folder } from '../../types/folder'
import { getFolderPath } from '../../utils/folder-tree'

interface FolderBreadcrumbProps {
  projectId: string
  activeFolder: Folder | null
  ancestors: Folder[]
}

interface BreadcrumbDropLinkProps {
  droppableId: string
  targetParentId: string | null
  targetDepth: number
  to: string
  className?: string
  children: React.ReactNode
}

function BreadcrumbDropLink({
  droppableId,
  targetParentId,
  targetDepth,
  to,
  className,
  children,
}: BreadcrumbDropLinkProps) {
  const droppable = useDroppable<FolderDropData>({
    id: droppableId,
    data: { targetParentId, targetDepth },
  })

  return (
    <Link
      to={to}
      {...droppable.attributes}
      {...droppable.listeners}
      className={cn(
        'rounded-sm px-1 py-0.5 transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none',
        getDropTargetClassName(droppable.dropState),
        className,
      )}
    >
      {children}
    </Link>
  )
}

export function FolderBreadcrumb({
  projectId,
  activeFolder,
  ancestors,
}: FolderBreadcrumbProps) {
  const { t } = useTranslation()
  const projectRootHref = getFolderPath(projectId)

  return (
    <nav
      aria-label={t('folders.breadcrumbAriaLabel')}
      className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
    >
      {activeFolder === null ? (
        <span
          aria-current="page"
          className="inline-flex items-center gap-1.5 font-medium text-foreground"
        >
          <StackSimpleIcon
            weight="duotone"
            className="size-3.5 text-primary"
            aria-hidden="true"
          />
          {t('folders.projectRoot')}
        </span>
      ) : (
        <>
          <BreadcrumbDropLink
            droppableId="breadcrumb-root"
            targetParentId={null}
            targetDepth={0}
            to={projectRootHref}
            className="inline-flex shrink-0 items-center gap-1.5"
          >
            <StackSimpleIcon className="size-3.5" aria-hidden="true" />
            {t('folders.projectRoot')}
          </BreadcrumbDropLink>
          {ancestors.map((ancestor, index) => {
            const isCurrent = index === ancestors.length - 1
            return (
              <span
                key={ancestor.id}
                className="inline-flex min-w-0 items-center gap-1.5"
              >
                <CaretRightIcon
                  className="size-3 shrink-0 text-muted-foreground/60"
                  aria-hidden="true"
                />
                {isCurrent ? (
                  <span
                    aria-current="page"
                    className="truncate font-medium text-foreground"
                  >
                    {ancestor.name}
                  </span>
                ) : (
                  <BreadcrumbDropLink
                    droppableId={`breadcrumb-${ancestor.id}`}
                    targetParentId={ancestor.id}
                    targetDepth={index + 1}
                    to={getFolderPath(projectId, ancestor.id)}
                    className="truncate"
                  >
                    {ancestor.name}
                  </BreadcrumbDropLink>
                )}
              </span>
            )
          })}
        </>
      )}
    </nav>
  )
}
