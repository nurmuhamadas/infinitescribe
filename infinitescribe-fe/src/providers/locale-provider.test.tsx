import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { LOCALE_STORAGE_KEY } from '@/lib/i18n'
import { stubNavigatorLanguages } from '@/test/stub-navigator-languages'

import { useLocale } from './locale-context'
import { LocaleProvider } from './locale-provider'

function LocaleConsumer() {
  const { locale, intlLocale, setLocale } = useLocale()

  return (
    <div>
      <span data-testid="locale">{locale}</span>
      <span data-testid="intl-locale">{intlLocale}</span>
      <button
        type="button"
        onClick={() => {
          setLocale('id')
        }}
      >
        Set ID
      </button>
      <button
        type="button"
        onClick={() => {
          setLocale('en')
        }}
      >
        Set EN
      </button>
    </div>
  )
}

describe('LocaleProvider', () => {
  const originalLanguages = window.navigator.languages
  const originalLanguage = window.navigator.language

  beforeEach(() => {
    window.localStorage.clear()
    stubNavigatorLanguages(['en-US'])
  })

  afterEach(() => {
    vi.restoreAllMocks()
    stubNavigatorLanguages(originalLanguages, originalLanguage)
  })

  it('auto-detects Indonesian on first visit when browser prefers id', () => {
    stubNavigatorLanguages(['id-ID', 'en-US'])

    render(
      <LocaleProvider>
        <LocaleConsumer />
      </LocaleProvider>,
    )

    expect(screen.getByTestId('locale')).toHaveTextContent('id')
    expect(screen.getByTestId('intl-locale')).toHaveTextContent('id-ID')
    expect(document.documentElement.lang).toBe('id')
    expect(document.title).toBe('InfiniteScribe — Transkripsi Lokal')
    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBeNull()
  })

  it('switches locale, persists to localStorage, and syncs html lang and document title', () => {
    render(
      <LocaleProvider>
        <LocaleConsumer />
      </LocaleProvider>,
    )

    expect(screen.getByTestId('locale')).toHaveTextContent('en')
    expect(document.documentElement.lang).toBe('en')
    expect(document.title).toBe('InfiniteScribe — Local Transcription')

    fireEvent.click(screen.getByRole('button', { name: 'Set ID' }))

    expect(screen.getByTestId('locale')).toHaveTextContent('id')
    expect(screen.getByTestId('intl-locale')).toHaveTextContent('id-ID')
    expect(document.documentElement.lang).toBe('id')
    expect(document.title).toBe('InfiniteScribe — Transkripsi Lokal')
    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('id')

    fireEvent.click(screen.getByRole('button', { name: 'Set EN' }))

    expect(screen.getByTestId('locale')).toHaveTextContent('en')
    expect(document.documentElement.lang).toBe('en')
    expect(document.title).toBe('InfiniteScribe — Local Transcription')
    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('en')
  })

  it('throws when useLocale is called outside LocaleProvider', () => {
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined)

    expect(() => render(<LocaleConsumer />)).toThrow(
      'useLocale must be used within a LocaleProvider',
    )

    consoleError.mockRestore()
  })
})
