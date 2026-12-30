import { MagnifyingGlassIcon, XIcon } from '@phosphor-icons/react'
import { cn } from 'cn'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export interface SearchInputProps {
  value: string
  onValueChange: (value: string) => void
  ariaLabel: string
  placeholder?: string
  clearLabel?: string
  className?: string
}

/** Controlled search input with a leading search icon and inline clear button. */
export function SearchInput({
  value,
  onValueChange,
  ariaLabel,
  placeholder,
  clearLabel,
  className,
}: SearchInputProps) {
  const { t } = useTranslation()
  const resolvedClearLabel = clearLabel ?? t('common.clearSearch')
  return (
    <div className={cn('relative', className)}>
      <MagnifyingGlassIcon
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        type="search"
        aria-label={ariaLabel}
        placeholder={placeholder}
        value={value}
        onChange={(event) => {
          onValueChange(event.target.value)
        }}
        className="bg-card pr-9 pl-9 [&::-webkit-search-cancel-button]:hidden"
      />
      {value.length > 0 ? (
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={resolvedClearLabel}
          onClick={() => {
            onValueChange('')
          }}
          className="absolute top-1/2 right-1.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
        >
          <XIcon aria-hidden="true" />
        </Button>
      ) : null}
    </div>
  )
}
