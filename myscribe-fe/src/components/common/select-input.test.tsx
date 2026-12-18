import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { selectOption } from '@/test/select-option'

import { SelectInput, type SelectOption } from './select-input'

type SortKey = 'name_asc' | 'name_desc'

const OPTIONS: readonly SelectOption<SortKey>[] = [
  { value: 'name_asc', label: 'Name (A–Z)' },
  { value: 'name_desc', label: 'Name (Z–A)' },
]

describe('SelectInput', () => {
  it('renders the selected option label and calls onValueChange on selection', async () => {
    const onValueChange = vi.fn()

    render(
      <SelectInput
        ariaLabel="Sort projects"
        value="name_asc"
        options={OPTIONS}
        onValueChange={onValueChange}
      />,
    )

    const trigger = screen.getByRole('combobox', { name: 'Sort projects' })
    expect(trigger).toHaveTextContent('Name (A–Z)')

    await selectOption(trigger, 'Name (Z–A)')

    expect(onValueChange).toHaveBeenCalledWith('name_desc')
  })

  it('prefers selectedLabel on the trigger and shows placeholder when value is empty', () => {
    const richOptions: readonly SelectOption<'base' | 'large'>[] = [
      {
        value: 'base',
        label: 'base (Unavailable)',
        selectedLabel: 'base',
        disabled: true,
      },
      { value: 'large', label: 'large', selectedLabel: 'large' },
    ]

    const { rerender } = render(
      <SelectInput
        ariaLabel="Transcription Model"
        value=""
        placeholder="No models available"
        options={richOptions}
        onValueChange={vi.fn()}
      />,
    )

    const trigger = screen.getByRole('combobox', {
      name: 'Transcription Model',
    })
    expect(trigger).toHaveTextContent('No models available')

    rerender(
      <SelectInput
        ariaLabel="Transcription Model"
        value="base"
        placeholder="No models available"
        options={richOptions}
        onValueChange={vi.fn()}
      />,
    )

    expect(trigger).toHaveTextContent('base')
  })
})
