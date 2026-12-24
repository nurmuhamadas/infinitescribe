import type { ComponentProps, ReactNode } from 'react'

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export interface SelectOption<T extends string = string> {
  value: T
  label: ReactNode
  selectedLabel?: ReactNode
  disabled?: boolean
}

export interface SelectInputProps<T extends string = string> {
  id?: string
  ariaLabel?: string
  value: T | ''
  options: readonly SelectOption<T>[]
  onValueChange: (value: T) => void
  placeholder?: string
  disabled?: boolean
  size?: ComponentProps<typeof SelectTrigger>['size']
  align?: ComponentProps<typeof SelectContent>['align']
  triggerClassName?: string
}

/** Controlled select dropdown backed by declarative option descriptors. */
export function SelectInput<T extends string = string>({
  id,
  ariaLabel,
  value,
  options,
  onValueChange,
  placeholder,
  disabled = false,
  size = 'default',
  align = 'center',
  triggerClassName,
}: SelectInputProps<T>) {
  const selectedOption = options.find((option) => option.value === value)
  const displayValue =
    selectedOption !== undefined
      ? (selectedOption.selectedLabel ?? selectedOption.label)
      : placeholder

  const selectedValue: string = value

  return (
    <Select
      value={selectedValue}
      disabled={disabled}
      onValueChange={(nextValue) => {
        const matched = options.find((option) => option.value === nextValue)
        if (matched !== undefined) {
          onValueChange(matched.value)
        }
      }}
    >
      <SelectTrigger
        id={id}
        aria-label={ariaLabel}
        size={size}
        className={triggerClassName}
      >
        <SelectValue placeholder={placeholder}>{displayValue}</SelectValue>
      </SelectTrigger>
      <SelectContent align={align}>
        <SelectGroup>
          {options.map((option) => (
            <SelectItem
              key={option.value}
              value={option.value}
              disabled={option.disabled ?? false}
            >
              {option.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}
