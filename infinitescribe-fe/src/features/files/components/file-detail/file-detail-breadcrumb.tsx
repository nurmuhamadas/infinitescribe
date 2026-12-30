import { CaretRightIcon, FolderSimpleIcon } from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

export interface FileDetailBreadcrumbItem {
  id: string
  label: string
  to: string
}

export interface FileDetailBreadcrumbProps {
  projectId: string
  projectName?: string | undefined
  folderAncestors?: readonly FileDetailBreadcrumbItem[] | undefined
  fileName: string
}

export function FileDetailBreadcrumb({
  projectId,
  projectName,
  folderAncestors = [],
  fileName,
}: FileDetailBreadcrumbProps) {
  const { t } = useTranslation()
  return (
    <nav
      aria-label={t('files.detail.breadcrumbAriaLabel')}
      className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
    >
      <Link
        to="/projects"
        className="rounded-sm px-1 py-0.5 transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
      >
        {t('nav.projects')}
      </Link>

      <CaretRightIcon
        className="size-3 shrink-0 text-muted-foreground/60"
        aria-hidden="true"
      />

      <Link
        to={`/projects/${projectId}`}
        className="inline-flex min-w-0 items-center gap-1 rounded-sm px-1 py-0.5 transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
      >
        <span className="truncate">
          {projectName ?? t('files.detail.projectFallback')}
        </span>
      </Link>

      {folderAncestors.map((folder) => (
        <span
          key={folder.id}
          className="inline-flex min-w-0 items-center gap-1.5"
        >
          <CaretRightIcon
            className="size-3 shrink-0 text-muted-foreground/60"
            aria-hidden="true"
          />
          <Link
            to={folder.to}
            className="inline-flex min-w-0 items-center gap-1 rounded-sm px-1 py-0.5 transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
          >
            <FolderSimpleIcon
              className="size-3.5 shrink-0"
              aria-hidden="true"
            />
            <span className="truncate">{folder.label}</span>
          </Link>
        </span>
      ))}

      <CaretRightIcon
        className="size-3 shrink-0 text-muted-foreground/60"
        aria-hidden="true"
      />

      <span
        aria-current="page"
        className="truncate font-medium text-foreground"
        title={fileName}
      >
        {fileName}
      </span>
    </nav>
  )
}
