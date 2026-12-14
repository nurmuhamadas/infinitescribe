import type { ComponentProps, ReactNode } from 'react'

import { cn } from '@/lib/utils'

interface AppStateImage {
  src: string
  alt: string
}

export interface AppStateProps extends Omit<
  ComponentProps<'div'>,
  'title' | 'children'
> {
  /** Decorative icon shown above the title. Ignored when `image` is set. */
  icon?: ReactNode
  /** Optional illustration shown above the title. */
  image?: AppStateImage
  title: string
  description?: ReactNode
  primaryAction?: ReactNode
  secondaryAction?: ReactNode
}

export function AppState({
  icon,
  image,
  title,
  description,
  primaryAction,
  secondaryAction,
  className,
  ...props
}: AppStateProps) {
  const hasMedia = image !== undefined || icon !== undefined
  const hasActions =
    primaryAction !== undefined || secondaryAction !== undefined

  return (
    <div
      data-slot="app-state"
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/30 px-6 py-16 text-center',
        className,
      )}
      {...props}
    >
      {image !== undefined ? (
        <img
          src={image.src}
          alt={image.alt}
          className="size-16 rounded-2xl object-contain"
        />
      ) : icon !== undefined ? (
        <div
          className="flex size-16 items-center justify-center text-muted-foreground [&_svg]:size-10"
          aria-hidden="true"
        >
          {icon}
        </div>
      ) : null}
      <h2
        className={cn(
          'font-heading text-lg font-semibold tracking-tight',
          hasMedia && 'mt-4',
        )}
      >
        {title}
      </h2>
      {description !== undefined ? (
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          {description}
        </p>
      ) : null}
      {hasActions ? (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          {primaryAction}
          {secondaryAction}
        </div>
      ) : null}
    </div>
  )
}
