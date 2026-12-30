import { useMemo, useState } from 'react'
import { cn } from 'cn'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import {
  Combobox,
  ComboboxContent,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
  ComboboxSeparator,
  ComboboxTrigger,
} from '@/components/ui/combobox'
import { getActiveLocale, type AppLocale } from '@/lib/i18n'

import type { TranscriptionModel } from '../types/file'
import {
  FILE_LANGUAGE_BY_CODE,
  formatLanguageOptionLabel,
  getLanguageModelHint,
  getMostUsedFileLanguages,
  getSortedFileLanguages,
  isLanguageCompatibleWithModel,
  type FileLanguage,
  type FileLanguageOption,
} from '../types/languages'

export interface LanguageComboboxProps {
  id?: string
  ariaLabel?: string
  ariaInvalid?: boolean
  ariaDescribedBy?: string | undefined
  value: FileLanguage
  onValueChange: (value: FileLanguage) => void
  selectedModel: TranscriptionModel | 'auto' | null
  disabled?: boolean
  triggerClassName?: string
}

const matchesLanguageQuery = (
  option: FileLanguageOption,
  normalizedQuery: string,
): boolean => {
  if (option.name.toLowerCase().includes(normalizedQuery)) {
    return true
  }
  if (option.code.toLowerCase().includes(normalizedQuery)) {
    return true
  }
  if (
    formatLanguageOptionLabel(option).toLowerCase().includes(normalizedQuery)
  ) {
    return true
  }
  return (
    option.aliases?.some((alias) =>
      alias.toLowerCase().includes(normalizedQuery),
    ) ?? false
  )
}

const isFileLanguage = (candidate: string): candidate is FileLanguage =>
  FILE_LANGUAGE_BY_CODE.has(candidate as FileLanguage)

function LanguageOptionItem({
  option,
  selectedModel,
  locale,
}: {
  option: FileLanguageOption
  selectedModel: TranscriptionModel | 'auto' | null
  locale: AppLocale
}) {
  const isCompatible = isLanguageCompatibleWithModel(option.code, selectedModel)
  const modelHint = !isCompatible ? getLanguageModelHint(option, locale) : null

  return (
    <ComboboxItem value={option.code} disabled={!isCompatible}>
      <span className="flex min-w-0 flex-col">
        <span className="truncate">{formatLanguageOptionLabel(option)}</span>
        {modelHint !== null ? (
          <span className="text-xs text-muted-foreground">{modelHint}</span>
        ) : null}
      </span>
    </ComboboxItem>
  )
}

/** Searchable Combobox for picking any of the 100 faster-whisper languages. */
export function LanguageCombobox({
  id,
  ariaLabel,
  ariaInvalid = false,
  ariaDescribedBy,
  value,
  onValueChange,
  selectedModel,
  disabled = false,
  triggerClassName,
}: LanguageComboboxProps) {
  const { t } = useTranslation()
  const activeLocale = getActiveLocale()
  const [query, setQuery] = useState('')
  const normalizedQuery = query.trim().toLowerCase()
  const isSearching = normalizedQuery.length > 0

  const allLanguages = useMemo(
    () => getSortedFileLanguages(activeLocale),
    [activeLocale],
  )
  const mostUsedLanguages = useMemo(
    () => getMostUsedFileLanguages(activeLocale),
    [activeLocale],
  )
  const localizedByCode = useMemo(
    () => new Map(allLanguages.map((entry) => [entry.code, entry])),
    [allLanguages],
  )

  const selectedOption = localizedByCode.get(value)
  const triggerLabel =
    selectedOption !== undefined
      ? formatLanguageOptionLabel(selectedOption)
      : value

  const filteredLanguages = useMemo(
    () =>
      isSearching
        ? allLanguages.filter((option) =>
            matchesLanguageQuery(option, normalizedQuery),
          )
        : allLanguages,
    [allLanguages, isSearching, normalizedQuery],
  )

  return (
    <Combobox
      value={value}
      inputValue={query}
      filter={null}
      disabled={disabled}
      itemToStringLabel={(code) => {
        const option = localizedByCode.get(code)
        return option !== undefined ? formatLanguageOptionLabel(option) : code
      }}
      onInputValueChange={(nextInputValue, eventDetails) => {
        if (eventDetails.reason === 'item-press') {
          setQuery('')
          return
        }
        setQuery(nextInputValue)
      }}
      onOpenChange={(open) => {
        if (!open) {
          setQuery('')
        }
      }}
      onValueChange={(nextValue) => {
        if (nextValue !== null && isFileLanguage(nextValue)) {
          onValueChange(nextValue)
          setQuery('')
        }
      }}
    >
      <ComboboxTrigger
        id={id}
        aria-label={ariaLabel}
        aria-invalid={ariaInvalid || undefined}
        aria-describedby={ariaDescribedBy}
        disabled={disabled}
        render={
          <Button
            variant="outline"
            className={cn(
              'h-9 w-full justify-between font-normal shadow-xs',
              ariaInvalid &&
                'border-destructive ring-3 ring-destructive/20 dark:border-destructive/50 dark:ring-destructive/40',
              triggerClassName,
            )}
          />
        }
      >
        <span className="truncate">{triggerLabel}</span>
      </ComboboxTrigger>

      <ComboboxContent className="w-(--anchor-width) min-w-64">
        <ComboboxInput
          showTrigger={false}
          placeholder={t('files.language.searchPlaceholder')}
          aria-label={t('files.language.searchAriaLabel')}
        />
        <ComboboxList>
          {isSearching ? (
            filteredLanguages.length > 0 ? (
              filteredLanguages.map((option) => (
                <LanguageOptionItem
                  key={option.code}
                  option={option}
                  selectedModel={selectedModel}
                  locale={activeLocale}
                />
              ))
            ) : (
              <div className="py-4 text-center text-sm text-muted-foreground">
                {t('files.language.empty')}
              </div>
            )
          ) : (
            <>
              <ComboboxGroup>
                <ComboboxLabel>{t('files.language.mostUsed')}</ComboboxLabel>
                {mostUsedLanguages.map((option) => (
                  <LanguageOptionItem
                    key={`most-used-${option.code}`}
                    option={option}
                    selectedModel={selectedModel}
                    locale={activeLocale}
                  />
                ))}
              </ComboboxGroup>
              <ComboboxSeparator />
              <ComboboxGroup>
                <ComboboxLabel>
                  {t('files.language.allLanguages')}
                </ComboboxLabel>
                {allLanguages.map((option) => (
                  <LanguageOptionItem
                    key={`all-${option.code}`}
                    option={option}
                    selectedModel={selectedModel}
                    locale={activeLocale}
                  />
                ))}
              </ComboboxGroup>
            </>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}
