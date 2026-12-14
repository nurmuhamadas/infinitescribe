import { ProjectsList } from '@/features/projects'

export function ProjectsView() {
  return (
    <section className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-6 py-12 sm:py-16">
      <header className="flex flex-col gap-1">
        <p className="text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase">
          Transcription work
        </p>
        <h1 className="font-heading text-3xl font-semibold tracking-tight text-foreground">
          Projects
        </h1>
        <p className="max-w-prose text-sm text-muted-foreground">
          Every body of transcription work starts as a project.
        </p>
      </header>
      <ProjectsList />
    </section>
  )
}
