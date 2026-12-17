import type { ButtonHTMLAttributes, ComponentType } from 'react'
import type { IconProps } from '@phosphor-icons/react'

import { cn } from '@/lib/utils'

interface FolderTreeItemButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'type' | 'onClick'
> {
  icon: ComponentType<IconProps>
  label: string
  isActive: boolean
  onClick: () => void
  className?: string
}

export function FolderTreeItemButton({
  icon: Icon,
  label,
  isActive,
  onClick,
  className,
  ...buttonProps
}: FolderTreeItemButtonProps) {
  return (
    <button
      {...buttonProps}
      type="button"
      aria-current={isActive ? 'location' : undefined}
      onClick={onClick}
      className={cn(
        'relative flex min-w-0 items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none',
        isActive
          ? 'bg-primary/[0.08] font-medium text-primary before:absolute before:inset-y-1.5 before:left-0 before:w-0.5 before:rounded-full before:bg-primary'
          : 'text-foreground/85 hover:bg-accent/70 hover:text-foreground',
        className,
      )}
    >
      <Icon
        weight={isActive ? 'duotone' : 'regular'}
        className={cn(
          'size-4 shrink-0',
          isActive ? 'text-primary' : 'text-muted-foreground',
        )}
        aria-hidden="true"
      />
      <span className="truncate">{label}</span>
    </button>
  )
}
