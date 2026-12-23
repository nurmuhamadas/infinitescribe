import { useMemo, useState } from 'react'
import { cn } from 'cn'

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

import type { TranscriptionModel } from '../types/file'
import {
  FILE_LANGUAGE_BY_CODE,
  FILE_LANGUAGES,
  formatLanguageOptionLabel,
  getLanguageModelHint,
  isLanguageCompatibleWithModel,
  MOST_USED_FILE_LANGUAGES,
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

const isFileLanguage = (value: string): value is FileLanguage =>
  FILE_LANGUAGE_BY_CODE.has(value as FileLanguage)

function LanguageOptionItem({
  option,
  selectedModel,
}: {
  option: FileLanguageOption
  selectedModel: TranscriptionModel | 'auto' | null
}) {
  const isCompatible = isLanguageCompatibleWithModel(option.code, selectedModel)
  const modelHint = !isCompatible ? getLanguageModelHint(option) : null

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
  const [query, setQuery] = useState('')
  const normalizedQuery = query.trim().toLowerCase()
  const isSearching = normalizedQuery.length > 0

  const selectedOption = FILE_LANGUAGE_BY_CODE.get(value)
  const triggerLabel =
    selectedOption !== undefined
      ? formatLanguageOptionLabel(selectedOption)
      : value

  const filteredLanguages = useMemo(
    () =>
      isSearching
        ? FILE_LANGUAGES.filter((option) =>
            matchesLanguageQuery(option, normalizedQuery),
          )
        : FILE_LANGUAGES,
    [isSearching, normalizedQuery],
  )

  return (
    <Combobox
      value={value}
      inputValue={query}
      filter={null}
      disabled={disabled}
      itemToStringLabel={(code) => {
        const option = FILE_LANGUAGE_BY_CODE.get(code)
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
          placeholder="Search language or code…"
          aria-label="Search languages"
        />
        <ComboboxList>
          {isSearching ? (
            filteredLanguages.length > 0 ? (
              filteredLanguages.map((option) => (
                <LanguageOptionItem
                  key={option.code}
                  option={option}
                  selectedModel={selectedModel}
                />
              ))
            ) : (
              <div className="py-4 text-center text-sm text-muted-foreground">
                No languages found.
              </div>
            )
          ) : (
            <>
              <ComboboxGroup>
                <ComboboxLabel>Most used</ComboboxLabel>
                {MOST_USED_FILE_LANGUAGES.map((option) => (
                  <LanguageOptionItem
                    key={`most-used-${option.code}`}
                    option={option}
                    selectedModel={selectedModel}
                  />
                ))}
              </ComboboxGroup>
              <ComboboxSeparator />
              <ComboboxGroup>
                <ComboboxLabel>All languages</ComboboxLabel>
                {FILE_LANGUAGES.map((option) => (
                  <LanguageOptionItem
                    key={`all-${option.code}`}
                    option={option}
                    selectedModel={selectedModel}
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
