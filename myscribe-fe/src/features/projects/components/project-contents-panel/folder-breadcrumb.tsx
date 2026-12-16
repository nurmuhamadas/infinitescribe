import { CaretRightIcon, StackSimpleIcon } from '@phosphor-icons/react'
import { Link } from 'react-router'

import type { Folder } from '../../types/folder'
import { getFolderPath } from '../../utils/folder-tree'

interface FolderBreadcrumbProps {
  projectId: string
  activeFolder: Folder | null
  ancestors: Folder[]
}

export function FolderBreadcrumb({
  projectId,
  activeFolder,
  ancestors,
}: FolderBreadcrumbProps) {
  const projectRootHref = getFolderPath(projectId)

  return (
    <nav
      aria-label="Folder path"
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
          Project root
        </span>
      ) : (
        <>
          <Link
            to={projectRootHref}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-sm transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
          >
            <StackSimpleIcon className="size-3.5" aria-hidden="true" />
            Project root
          </Link>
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
                  <Link
                    to={getFolderPath(projectId, ancestor.id)}
                    className="truncate rounded-sm transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
                  >
                    {ancestor.name}
                  </Link>
                )}
              </span>
            )
          })}
        </>
      )}
    </nav>
  )
}
