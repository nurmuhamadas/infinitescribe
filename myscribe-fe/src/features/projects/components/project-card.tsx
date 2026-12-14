import { FolderSimpleIcon } from '@phosphor-icons/react'
import { Link } from 'react-router'

import { cn } from '@/lib/utils'

import type { Project } from '../types/project'

interface ProjectCardProps {
  project: Project
}

export function ProjectCard({ project }: ProjectCardProps) {
  return (
    <li className="project-card">
      <Link
        to={`/projects/${project.id}`}
        className="group block rounded-lg focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:outline-none"
      >
        <article className="project-card-shape bg-muted p-5 pt-9 text-foreground transition-colors group-hover:bg-muted/80">
          <p className="flex items-center gap-1.5 text-[0.625rem] font-semibold tracking-[0.18em] text-muted-foreground uppercase">
            <FolderSimpleIcon className="size-3.5" aria-hidden="true" />
            Project
          </p>
          <h2 className="mt-3 font-heading text-lg font-semibold tracking-tight">
            {project.name}
          </h2>
          <p
            className={cn(
              'mt-1 line-clamp-2 text-sm text-muted-foreground',
              project.description === null && 'italic',
            )}
          >
            {project.description ?? 'No description'}
          </p>
          <p className="mt-6 text-xs text-muted-foreground">
            {project.folder_count} folders · {project.item_count} files
          </p>
        </article>
      </Link>
    </li>
  )
}
