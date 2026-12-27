import { useRef } from 'react'
import { CheckCircleIcon, MoonIcon, SunIcon } from '@phosphor-icons/react'

import { cn } from '@/lib/utils'
import { type Theme, useTheme } from '@/providers'

interface ThemeOption {
  value: Theme
  label: string
  description: string
  icon: typeof SunIcon
}

const THEME_OPTIONS: readonly ThemeOption[] = [
  {
    value: 'light',
    label: 'Light',
    description: 'Studio paper surface for bright environments.',
    icon: SunIcon,
  },
  {
    value: 'dark',
    label: 'Dark',
    description: 'Low-glare ink surface for dim rooms.',
    icon: MoonIcon,
  },
]

export function AppearanceSection() {
  const { theme, setTheme } = useTheme()
  const radioRefs = useRef<(HTMLButtonElement | null)[]>([])

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex: number | null = null
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (index + 1) % THEME_OPTIONS.length
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (index - 1 + THEME_OPTIONS.length) % THEME_OPTIONS.length
    }

    if (nextIndex === null) {
      return
    }

    event.preventDefault()
    const nextOption = THEME_OPTIONS[nextIndex]
    if (nextOption) {
      setTheme(nextOption.value)
      radioRefs.current[nextIndex]?.focus()
    }
  }

  return (
    <section
      data-tour="settings-appearance"
      aria-labelledby="settings-appearance-heading"
      className="grid grid-cols-1 gap-6 lg:grid-cols-[240px_1fr] lg:gap-10"
    >
      <div className="flex flex-col gap-1.5">
        <h2
          id="settings-appearance-heading"
          className="font-heading text-base font-semibold tracking-tight text-foreground"
        >
          Appearance
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Choose how InfiniteScribe looks on this device. Your preference saves
          immediately.
        </p>
      </div>

      <div className="rounded-lg border border-border bg-card p-5">
        <div
          role="radiogroup"
          aria-labelledby="settings-appearance-heading"
          className="grid grid-cols-1 gap-3 sm:grid-cols-2"
        >
          {THEME_OPTIONS.map((option, index) => {
            const Icon = option.icon
            const isSelected = theme === option.value

            return (
              <button
                key={option.value}
                ref={(node) => {
                  radioRefs.current[index] = node
                }}
                type="button"
                role="radio"
                aria-checked={isSelected}
                tabIndex={isSelected ? 0 : -1}
                onKeyDown={(event) => {
                  handleKeyDown(event, index)
                }}
                onClick={() => {
                  setTheme(option.value)
                }}
                className={cn(
                  'group flex items-start gap-3.5 rounded-lg border px-4 py-3.5 text-left transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50',
                  isSelected
                    ? 'border-primary bg-primary/5 text-foreground'
                    : 'border-border bg-background/60 text-foreground hover:bg-muted/60',
                )}
              >
                <span
                  className={cn(
                    'mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border transition-colors',
                    isSelected
                      ? 'border-primary/25 bg-primary/12 text-primary'
                      : 'border-border bg-card text-muted-foreground group-hover:text-foreground',
                  )}
                >
                  <Icon
                    className="size-4"
                    weight={isSelected ? 'fill' : 'regular'}
                    aria-hidden="true"
                  />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex items-center justify-between gap-2 text-sm font-medium text-foreground">
                    <span>{option.label}</span>
                    {isSelected ? (
                      <CheckCircleIcon
                        className="size-4 shrink-0 text-primary"
                        weight="fill"
                        aria-hidden="true"
                      />
                    ) : null}
                  </span>
                  <span className="text-xs leading-relaxed text-muted-foreground">
                    {option.description}
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </section>
  )
}
