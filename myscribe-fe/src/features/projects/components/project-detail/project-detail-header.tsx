import { useState, type ReactNode } from 'react'
import {
  ArrowLeftIcon,
  FolderSimpleIcon,
  PencilSimpleIcon,
  TrashIcon,
} from '@phosphor-icons/react'
import { Link, useNavigate } from 'react-router'

import { Button, buttonVariants } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { cn } from '@/lib/utils'

import type { Project } from '../../types/project'
import { CreateProjectDialog } from '../create-project-dialog'
import { DeleteProjectDialog } from '../delete-project-dialog'

interface ProjectDetailHeaderProps {
  project: Project
  isSheetOpen: boolean
  onSheetOpenChange: (open: boolean) => void
  mobileFolderTree: ReactNode
}

export function ProjectDetailHeader({
  project,
  isSheetOpen,
  onSheetOpenChange,
  mobileFolderTree,
}: ProjectDetailHeaderProps) {
  const navigate = useNavigate()

  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)

  return (
    <header className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/projects"
          className={cn(
            buttonVariants({ variant: 'ghost', size: 'sm' }),
            '-ml-2.5 text-muted-foreground hover:text-foreground',
          )}
        >
          <ArrowLeftIcon data-icon="inline-start" aria-hidden="true" />
          Back to projects
        </Link>

        <Sheet open={isSheetOpen} onOpenChange={onSheetOpenChange}>
          <SheetTrigger
            render={
              <Button variant="outline" size="sm" className="lg:hidden" />
            }
          >
            <FolderSimpleIcon data-icon="inline-start" aria-hidden="true" />
            Folders
          </SheetTrigger>
          <SheetContent side="left">
            <SheetHeader>
              <SheetTitle>Folders</SheetTitle>
            </SheetHeader>
            <div className="px-4 pt-2">{mobileFolderTree}</div>
          </SheetContent>
        </Sheet>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1.5">
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {project.name}
          </h1>
          <p
            className={cn(
              'max-w-prose text-sm leading-relaxed text-muted-foreground',
              project.description === null && 'italic',
            )}
          >
            {project.description ?? 'No description'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setIsEditOpen(true)
            }}
          >
            <PencilSimpleIcon data-icon="inline-start" aria-hidden="true" />
            Edit
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => {
              setIsDeleteOpen(true)
            }}
          >
            <TrashIcon data-icon="inline-start" aria-hidden="true" />
            Delete
          </Button>
        </div>
      </div>

      <CreateProjectDialog
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        project={project}
      />
      <DeleteProjectDialog
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        project={project}
        onDeleted={() => {
          void navigate('/projects')
        }}
      />
    </header>
  )
}
