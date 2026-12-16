import {
  DotsThreeIcon,
  FileTextIcon,
  FolderSimpleIcon,
  PencilSimpleIcon,
  TrashIcon,
} from '@phosphor-icons/react'
import { Link } from 'react-router'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

import type { Project } from '../../types/project'

interface ProjectCardProps {
  project: Project
  onEdit?: ((project: Project) => void) | undefined
  onDelete?: ((project: Project) => void) | undefined
}

export function ProjectCard({ project, onEdit, onDelete }: ProjectCardProps) {
  return (
    <li className="relative">
      <Link
        to={`/projects/${project.id}`}
        className="group block h-full rounded-xl focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
      >
        <article className="flex h-full flex-col rounded-xl border border-border bg-card p-5 text-card-foreground transition-colors duration-150 group-hover:border-primary/40">
          <div className="flex items-start justify-between gap-3 pr-10">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-colors duration-150 group-hover:bg-primary/10 group-hover:text-primary">
              <FolderSimpleIcon className="size-4.5" aria-hidden="true" />
            </span>
          </div>

          <h2 className="mt-4 font-heading text-base font-semibold tracking-tight text-foreground transition-colors group-hover:text-primary">
            {project.name}
          </h2>
          <p
            className={cn(
              'mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground',
              project.description === null && 'italic',
            )}
          >
            {project.description ?? 'No description'}
          </p>

          <div className="mt-auto flex items-center gap-4 border-t border-border/70 pt-3.5 text-xs text-muted-foreground tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <FolderSimpleIcon className="size-3.5" aria-hidden="true" />
              {project.folder_count} folders
            </span>
            <span className="inline-flex items-center gap-1.5">
              <FileTextIcon className="size-3.5" aria-hidden="true" />
              {project.file_count} files
            </span>
          </div>
        </article>
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`Actions for ${project.name}`}
              className="absolute top-4 right-4 z-10 text-muted-foreground hover:text-foreground"
            />
          }
        >
          <DotsThreeIcon weight="bold" aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuGroup>
            <DropdownMenuItem
              onClick={() => {
                onEdit?.(project)
              }}
            >
              <PencilSimpleIcon aria-hidden="true" />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem
              variant="destructive"
              onClick={() => {
                onDelete?.(project)
              }}
            >
              <TrashIcon aria-hidden="true" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  )
}
