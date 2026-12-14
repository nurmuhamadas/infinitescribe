import { useState } from 'react'
import { PlusIcon } from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'

import { CreateProjectDialog } from './create-project-dialog'
import { ProjectsList } from './projects-list'

export function ProjectsSection() {
  const [isCreateOpen, setIsCreateOpen] = useState(false)

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-6 py-12 sm:py-16">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
            Transcription work
          </p>
          <h1 className="font-heading text-3xl font-semibold tracking-tight text-foreground">
            Projects
          </h1>
          <p className="max-w-prose text-sm text-muted-foreground">
            Every body of transcription work starts as a project.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => {
            setIsCreateOpen(true)
          }}
        >
          <PlusIcon />
          Create project
        </Button>
      </header>
      <ProjectsList
        onCreateProject={() => {
          setIsCreateOpen(true)
        }}
      />
      <CreateProjectDialog open={isCreateOpen} onOpenChange={setIsCreateOpen} />
    </section>
  )
}
