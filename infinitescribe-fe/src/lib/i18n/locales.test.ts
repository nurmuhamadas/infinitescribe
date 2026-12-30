import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { stubNavigatorLanguages } from '@/test/stub-navigator-languages'

import {
  detectBrowserLocale,
  getLocalizedDocsUrl,
  LOCALE_STORAGE_KEY,
  resolveInitialLocale,
} from './locales'

describe('i18n locale helpers', () => {
  const originalLanguages = window.navigator.languages
  const originalLanguage = window.navigator.language

  beforeEach(() => {
    window.localStorage.clear()
  })

  afterEach(() => {
    stubNavigatorLanguages(originalLanguages, originalLanguage)
  })

  it('detects id when Indonesian is the preferred browser language', () => {
    stubNavigatorLanguages(['id-ID', 'en-US'])
    expect(detectBrowserLocale()).toBe('id')

    stubNavigatorLanguages(['id'])
    expect(detectBrowserLocale()).toBe('id')
  })

  it('defaults to en for English or unsupported browser languages', () => {
    stubNavigatorLanguages(['en-US', 'id-ID'])
    expect(detectBrowserLocale()).toBe('en')

    stubNavigatorLanguages(['fr-FR', 'de-DE'])
    expect(detectBrowserLocale()).toBe('en')
  })

  it('prefers valid stored locale over browser preference', () => {
    stubNavigatorLanguages(['id-ID'])
    window.localStorage.setItem(LOCALE_STORAGE_KEY, 'en')
    expect(resolveInitialLocale()).toBe('en')

    stubNavigatorLanguages(['en-US'])
    window.localStorage.setItem(LOCALE_STORAGE_KEY, 'id')
    expect(resolveInitialLocale()).toBe('id')
  })

  it('falls back to browser detection when stored locale is invalid', () => {
    stubNavigatorLanguages(['id-ID'])
    window.localStorage.setItem(LOCALE_STORAGE_KEY, 'jp')
    expect(resolveInitialLocale()).toBe('id')
  })

  it('routes docs URLs to /docs/ for en and /id/docs/ for id', () => {
    expect(
      getLocalizedDocsUrl('https://infinitescribe.nurmuhamadas.dev/docs', 'en'),
    ).toBe('https://infinitescribe.nurmuhamadas.dev/docs/')
    expect(
      getLocalizedDocsUrl(
        'https://infinitescribe.nurmuhamadas.dev/docs/',
        'id',
      ),
    ).toBe('https://infinitescribe.nurmuhamadas.dev/id/docs/')
    expect(getLocalizedDocsUrl('https://docs.example.com/guide', 'en')).toBe(
      'https://docs.example.com/guide/',
    )
    expect(getLocalizedDocsUrl('https://docs.example.com/guide', 'id')).toBe(
      'https://docs.example.com/guide/id/',
    )
  })
})
