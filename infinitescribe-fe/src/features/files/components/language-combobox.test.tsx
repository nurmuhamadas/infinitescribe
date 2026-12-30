import { useState } from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { i18n } from '@/lib/i18n'

import type { TranscriptionModel } from '../types/file'
import type { FileLanguage } from '../types/languages'
import { LanguageCombobox } from './language-combobox'

const CANTONESE_MODEL_HINT = 'Requires large-v3 or large-v3-turbo'

function ControlledLanguageCombobox({
  initialValue = 'en',
  selectedModel = 'base',
  onValueChange,
}: {
  initialValue?: FileLanguage
  selectedModel?: TranscriptionModel | 'auto' | null
  onValueChange?: (value: FileLanguage) => void
}) {
  const [value, setValue] = useState<FileLanguage>(initialValue)

  return (
    <LanguageCombobox
      ariaLabel="Language"
      value={value}
      selectedModel={selectedModel}
      onValueChange={(next) => {
        setValue(next)
        onValueChange?.(next)
      }}
    />
  )
}

describe('LanguageCombobox', () => {
  it('shows Most used group at the top followed by all 100 languages formatted as Name (code) when unfiltered', async () => {
    render(<ControlledLanguageCombobox />)

    const trigger = screen.getByRole('combobox', { name: /language/i })
    expect(trigger).toHaveTextContent('English (en)')

    fireEvent.click(trigger)

    const mostUsedHeading = await screen.findByText('Most used')
    const allLanguagesHeading = screen.getByText('All languages')
    expect(mostUsedHeading).toBeInTheDocument()
    expect(allLanguagesHeading).toBeInTheDocument()

    // Most used group appears before All languages group
    expect(
      mostUsedHeading.compareDocumentPosition(allLanguagesHeading) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()

    const listbox = screen.getByRole('listbox')
    const options = within(listbox).getAllByRole('option')
    // 11 curated "Most used" + 100 alphabetical "All languages"
    expect(options).toHaveLength(111)
    expect(options[0]).toHaveTextContent('English (en)')
    expect(options[1]).toHaveTextContent('Indonesian (id)')
    expect(options[10]).toHaveTextContent('Hindi (hi)')
    expect(options[11]).toHaveTextContent('Afrikaans (af)')
    expect(options[110]).toHaveTextContent('Yoruba (yo)')
  })

  it('collapses to a flat deduplicated list when searching by English name, ISO code, or jv alias', async () => {
    const onValueChange = vi.fn()
    render(<ControlledLanguageCombobox onValueChange={onValueChange} />)

    fireEvent.click(screen.getByRole('combobox', { name: /language/i }))
    const searchInput = await screen.findByPlaceholderText(/search language/i)

    // Search by English name ("English" is in both Most used and All languages, must appear once)
    fireEvent.change(searchInput, { target: { value: 'english' } })
    expect(screen.queryByText('Most used')).not.toBeInTheDocument()
    expect(screen.queryByText('All languages')).not.toBeInTheDocument()
    expect(screen.getAllByRole('option')).toHaveLength(1)
    expect(
      screen.getByRole('option', { name: 'English (en)' }),
    ).toBeInTheDocument()

    // Search by ISO code
    fireEvent.change(searchInput, { target: { value: 'ja' } })
    expect(
      screen.getByRole('option', { name: 'Japanese (ja)' }),
    ).toBeInTheDocument()

    // Search by jv alias matches Javanese (jw)
    fireEvent.change(searchInput, { target: { value: 'jv' } })
    const javaneseOptions = screen.getAllByRole('option')
    expect(javaneseOptions).toHaveLength(1)
    const javaneseOption = screen.getByRole('option', { name: 'Javanese (jw)' })
    expect(javaneseOption).toBeInTheDocument()

    fireEvent.click(javaneseOption)
    expect(onValueChange).toHaveBeenCalledWith('jw')
    expect(
      screen.getByRole('combobox', { name: /language/i }),
    ).toHaveTextContent('Javanese (jw)')
  })

  it('disables Cantonese (yue) with model hint on tiny-medium and allows selection on large-v3 and large-v3-turbo', async () => {
    const onValueChange = vi.fn()
    const { rerender } = render(
      <ControlledLanguageCombobox
        selectedModel="small"
        onValueChange={onValueChange}
      />,
    )

    fireEvent.click(screen.getByRole('combobox', { name: /language/i }))
    const searchInput = await screen.findByPlaceholderText(/search language/i)
    fireEvent.change(searchInput, { target: { value: 'yue' } })

    const disabledCantonese = screen.getByRole('option', {
      name: /Cantonese \(yue\)/i,
    })
    expect(disabledCantonese).toHaveAttribute('aria-disabled', 'true')
    expect(disabledCantonese).toHaveTextContent(CANTONESE_MODEL_HINT)

    fireEvent.click(disabledCantonese)
    expect(onValueChange).not.toHaveBeenCalled()

    // Switch to large-v3-turbo: Cantonese becomes selectable
    rerender(
      <ControlledLanguageCombobox
        selectedModel="large-v3-turbo"
        onValueChange={onValueChange}
      />,
    )

    const enabledCantonese = screen.getByRole('option', {
      name: /Cantonese \(yue\)/i,
    })
    expect(enabledCantonese).not.toHaveAttribute('aria-disabled', 'true')
    expect(enabledCantonese).not.toHaveTextContent(CANTONESE_MODEL_HINT)

    fireEvent.click(enabledCantonese)
    expect(onValueChange).toHaveBeenCalledWith('yue')
  })

  it('renders localized Indonesian group headings, language names, and model hints', async () => {
    await i18n.changeLanguage('id')
    render(<ControlledLanguageCombobox selectedModel="small" />)

    const trigger = screen.getByRole('combobox', { name: /language/i })
    expect(trigger).toHaveTextContent('Inggris (en)')

    fireEvent.click(trigger)

    expect(
      await screen.findByText('Paling sering digunakan'),
    ).toBeInTheDocument()
    expect(screen.getByText('Semua bahasa')).toBeInTheDocument()

    const searchInput = await screen.findByPlaceholderText(
      /cari bahasa atau kode/i,
    )
    fireEvent.change(searchInput, { target: { value: 'yue' } })

    const cantonese = screen.getByRole('option', { name: /Kanton \(yue\)/i })
    expect(cantonese).toHaveAttribute('aria-disabled', 'true')
    expect(cantonese).toHaveTextContent(
      'Memerlukan large-v3 atau large-v3-turbo',
    )
  })
})
