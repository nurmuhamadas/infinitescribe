import {
  ArrowRightIcon,
  DotsThreeVerticalIcon,
  FolderSimpleIcon,
  PencilSimpleIcon,
  TrashIcon,
} from '@phosphor-icons/react'
import { Link } from 'react-router'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

import type { Project } from '../types/project'

interface ProjectCardProps {
  project: Project
  onEdit?: ((project: Project) => void) | undefined
  onDelete?: ((project: Project) => void) | undefined
}

export function ProjectCard({ project, onEdit, onDelete }: ProjectCardProps) {
  return (
    <li className="project-card relative">
      <Link
        to={`/projects/${project.id}`}
        className="group block rounded-lg focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:outline-none"
      >
        <article className="project-card-shape bg-muted p-5 pt-9 text-foreground transition-colors group-hover:bg-muted/80">
          <p className="flex items-center gap-1.5 pr-9 text-[0.625rem] font-semibold tracking-[0.18em] text-muted-foreground uppercase">
            <FolderSimpleIcon className="size-3.5" aria-hidden="true" />
            <span className="-mb-0.5">Project</span>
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
          <div className="mt-6 flex items-center justify-between text-xs text-muted-foreground">
            <p>
              {project.folder_count} folders · {project.item_count} files
            </p>
            <ArrowRightIcon
              className="size-3.5 -translate-x-1 text-primary-foreground opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 motion-reduce:transition-none"
              aria-hidden="true"
            />
          </div>
        </article>
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Actions for ${project.name}`}
              className="absolute top-8 right-4 z-10 text-muted-foreground hover:text-foreground"
            />
          }
        >
          <DotsThreeVerticalIcon weight="bold" aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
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
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  )
}
