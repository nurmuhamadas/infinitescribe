import { FolderSimpleIcon } from '@phosphor-icons/react'

import type { Project } from '../types/project'

interface ProjectCardProps {
  project: Project
}

export function ProjectCard({ project }: ProjectCardProps) {
  return (
    <li className="project-card">
      <article className="project-card-shape bg-muted p-5 pt-9 text-foreground">
        <p className="flex items-center gap-1.5 text-[0.625rem] font-semibold tracking-[0.18em] text-muted-foreground uppercase">
          <FolderSimpleIcon className="size-3.5" aria-hidden="true" />
          Project
        </p>
        <h2 className="mt-3 font-heading text-lg font-semibold tracking-tight">
          {project.name}
        </h2>
        {project.description === null ? (
          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground italic">
            No description
          </p>
        ) : (
          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
            {project.description}
          </p>
        )}
        <p className="mt-6 text-xs text-muted-foreground">
          {project.folder_count} folders · {project.item_count} files
        </p>
      </article>
    </li>
  )
}
