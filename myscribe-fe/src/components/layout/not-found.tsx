import { CompassIcon } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'

import { AppState } from '@/components/common/app-state'
import { buttonVariants } from '@/components/ui/button'

export interface NotFoundProps {
  title: string
  description: ReactNode
  actions?: ReactNode
}

export function NotFound({ title, description, actions }: NotFoundProps) {
  const resolvedActions =
    actions === undefined ? (
      <Link to="/projects" className={buttonVariants({ variant: 'outline' })}>
        Back to projects
      </Link>
    ) : (
      actions
    )

  return (
    <section className="mx-auto w-full max-w-3xl px-6 py-16 sm:py-24">
      <AppState
        icon={<CompassIcon />}
        title={title}
        description={description}
        primaryAction={resolvedActions}
      />
    </section>
  )
}
