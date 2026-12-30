import { useState, type ReactNode } from 'react'
import {
  ArrowLeftIcon,
  FolderSimpleIcon,
  PencilSimpleIcon,
  TrashIcon,
} from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'

import { ActionsMenu } from '@/components/common/actions-menu'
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
  const { t } = useTranslation()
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
          {t('common.backToProjects')}
        </Link>

        <Sheet open={isSheetOpen} onOpenChange={onSheetOpenChange}>
          <SheetTrigger
            render={
              <Button variant="outline" size="sm" className="lg:hidden" />
            }
          >
            <FolderSimpleIcon data-icon="inline-start" aria-hidden="true" />
            {t('folders.heading')}
          </SheetTrigger>
          <SheetContent side="left">
            <SheetHeader>
              <SheetTitle>{t('folders.heading')}</SheetTitle>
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
            {project.description ?? t('projects.noDescription')}
          </p>
        </div>
        <ActionsMenu
          ariaLabel={t('common.actionsFor', { name: project.name })}
          triggerVariant="outline"
          items={[
            {
              label: t('common.edit'),
              icon: <PencilSimpleIcon aria-hidden="true" />,
              onSelect: () => {
                setIsEditOpen(true)
              },
            },
            {
              label: t('common.delete'),
              icon: <TrashIcon aria-hidden="true" />,
              variant: 'destructive',
              onSelect: () => {
                setIsDeleteOpen(true)
              },
            },
          ]}
        />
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
