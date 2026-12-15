import { FolderSimpleIcon } from '@phosphor-icons/react'
import { Link } from 'react-router'

import { buttonVariants } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { HealthStatus } from '@/features/health'

export function HomeView() {
  return (
    <section className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-6 py-16 sm:py-24">
      <div className="flex max-w-2xl flex-col gap-4">
        <h1 className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Turn recordings into searchable text
        </h1>
        <p className="max-w-prose text-base leading-relaxed text-muted-foreground">
          Organize interviews, meetings, and media into projects so every audio
          and video file has a clear home for transcription.
        </p>
        <div className="pt-2">
          <Link to="/projects" className={buttonVariants({ size: 'lg' })}>
            <FolderSimpleIcon data-icon="inline-start" aria-hidden="true" />
            Open projects
          </Link>
        </div>
      </div>

      <Separator />

      <div className="flex flex-col gap-2">
        <h2 className="text-xs font-medium text-muted-foreground">
          Service status
        </h2>
        <div>
          <HealthStatus />
        </div>
      </div>
    </section>
  )
}
