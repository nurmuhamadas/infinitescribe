import { CheckIcon, type FolderSimpleIcon } from '@phosphor-icons/react'

import { cn } from '@/lib/utils'

interface DestinationOptionProps {
  label: string
  icon: typeof FolderSimpleIcon
  isSelected: boolean
  disabledReason: string | null
  onSelect: () => void
}

export function DestinationOption({
  label,
  icon: Icon,
  isSelected,
  disabledReason,
  onSelect,
}: DestinationOptionProps) {
  const isDisabled = disabledReason !== null

  return (
    <button
      type="button"
      role="radio"
      aria-checked={isSelected}
      disabled={isDisabled}
      onClick={onSelect}
      className={cn(
        'flex w-full items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-left text-sm transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none',
        isDisabled
          ? 'cursor-not-allowed border-transparent text-muted-foreground/60'
          : isSelected
            ? 'border-primary/40 bg-primary/[0.08] font-medium text-primary'
            : 'border-transparent text-foreground hover:bg-accent/70',
      )}
    >
      <span className="flex min-w-0 items-center gap-2">
        <Icon
          weight={isSelected ? 'duotone' : 'regular'}
          className="size-4 shrink-0"
          aria-hidden="true"
        />
        <span className="truncate">{label}</span>
      </span>
      {disabledReason !== null ? (
        <span className="shrink-0 text-[11px] text-muted-foreground/80">
          {disabledReason}
        </span>
      ) : isSelected ? (
        <CheckIcon
          className="size-4 shrink-0 text-primary"
          aria-hidden="true"
        />
      ) : null}
    </button>
  )
}
