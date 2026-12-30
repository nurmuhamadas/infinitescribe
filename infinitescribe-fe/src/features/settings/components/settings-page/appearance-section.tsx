import { useRef } from 'react'
import {
  CheckCircleIcon,
  GlobeIcon,
  MoonIcon,
  SunIcon,
} from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'

import { type AppLocale } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { type Theme, useLocale, useTheme } from '@/providers'

interface RadioCardOption<T extends string> {
  value: T
  label: string
  description: string
  icon: typeof SunIcon
}

interface RadioCardGroupProps<T extends string> {
  labelledBy: string
  options: readonly RadioCardOption<T>[]
  value: T
  onSelect: (value: T) => void
}

function RadioCardGroup<T extends string>({
  labelledBy,
  options,
  value,
  onSelect,
}: RadioCardGroupProps<T>) {
  const radioRefs = useRef<(HTMLButtonElement | null)[]>([])

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex: number | null = null
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (index + 1) % options.length
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (index - 1 + options.length) % options.length
    }

    if (nextIndex === null) {
      return
    }

    event.preventDefault()
    const nextOption = options[nextIndex]
    if (nextOption) {
      onSelect(nextOption.value)
      radioRefs.current[nextIndex]?.focus()
    }
  }

  return (
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      className="grid grid-cols-1 gap-3 sm:grid-cols-2"
    >
      {options.map((option, index) => {
        const Icon = option.icon
        const isSelected = value === option.value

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
              onSelect(option.value)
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
  )
}

export function AppearanceSection() {
  const { t } = useTranslation()
  const { theme, setTheme } = useTheme()
  const { locale, setLocale } = useLocale()

  const themeOptions: readonly RadioCardOption<Theme>[] = [
    {
      value: 'light',
      label: t('settings.appearance.light'),
      description: t('settings.appearance.lightDescription'),
      icon: SunIcon,
    },
    {
      value: 'dark',
      label: t('settings.appearance.dark'),
      description: t('settings.appearance.darkDescription'),
      icon: MoonIcon,
    },
  ]

  const localeOptions: readonly RadioCardOption<AppLocale>[] = [
    {
      value: 'en',
      label: t('language.english'),
      description: t('language.englishDescription'),
      icon: GlobeIcon,
    },
    {
      value: 'id',
      label: t('language.indonesian'),
      description: t('language.indonesianDescription'),
      icon: GlobeIcon,
    },
  ]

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
          {t('settings.appearance.title')}
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {t('settings.appearance.description')}
        </p>
      </div>

      <div className="flex flex-col gap-5 rounded-lg border border-border bg-card p-5">
        <div className="flex flex-col gap-3">
          <h3
            id="settings-theme-heading"
            className="text-sm font-medium text-foreground"
          >
            {t('settings.appearance.themeLabel')}
          </h3>
          <RadioCardGroup
            labelledBy="settings-theme-heading"
            options={themeOptions}
            value={theme}
            onSelect={setTheme}
          />
        </div>

        <div className="flex flex-col gap-3 border-t border-border pt-5">
          <div className="flex flex-col gap-1">
            <h3
              id="settings-display-language-heading"
              className="text-sm font-medium text-foreground"
            >
              {t('language.label')}
            </h3>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {t('language.description')}
            </p>
          </div>
          <RadioCardGroup
            labelledBy="settings-display-language-heading"
            options={localeOptions}
            value={locale}
            onSelect={setLocale}
          />
        </div>
      </div>
    </section>
  )
}
