import type { ComponentProps, ReactNode } from 'react'
import { DotsThreeIcon } from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

export interface ActionMenuItem {
  label: string
  icon?: ReactNode
  variant?: 'default' | 'destructive'
  disabled?: boolean
  onSelect: () => void
}

export interface ActionsMenuProps {
  ariaLabel: string
  items: readonly ActionMenuItem[]
  triggerSize?: 'icon-xs' | 'icon-sm'
  triggerClassName?: string
  align?: ComponentProps<typeof DropdownMenuContent>['align']
}

/** Three-dots dropdown trigger for declarative action lists. */
export function ActionsMenu({
  ariaLabel,
  items,
  triggerSize = 'icon-sm',
  triggerClassName,
  align = 'end',
}: ActionsMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size={triggerSize}
            aria-label={ariaLabel}
            className={cn(
              'text-muted-foreground hover:text-foreground',
              triggerClassName,
            )}
          />
        }
      >
        <DotsThreeIcon weight="bold" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align}>
        <DropdownMenuGroup>
          {items.map((item) => (
            <DropdownMenuItem
              key={item.label}
              variant={item.variant ?? 'default'}
              disabled={item.disabled ?? false}
              onClick={item.onSelect}
            >
              {item.icon}
              {item.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
