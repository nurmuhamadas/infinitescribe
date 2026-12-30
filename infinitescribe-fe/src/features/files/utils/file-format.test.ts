import { describe, expect, it } from 'vitest'

import { i18n } from '@/lib/i18n'

import {
  FILE_LANGUAGES,
  getLanguageModelError,
  getSortedFileLanguages,
} from '../types/languages'
import {
  formatFileSize,
  formatUploadedAt,
  getLanguageLabel,
  getStatusLabel,
  resolveFileErrorMessage,
} from './file-format'

describe('getLanguageLabel', () => {
  it('returns clean English names for all 100 faster-whisper languages', () => {
    expect(FILE_LANGUAGES).toHaveLength(100)
    expect(getLanguageLabel('en', 'en')).toBe('English')
    expect(getLanguageLabel('id', 'en')).toBe('Indonesian')
    expect(getLanguageLabel('ja', 'en')).toBe('Japanese')
    expect(getLanguageLabel('jw', 'en')).toBe('Javanese')
    expect(getLanguageLabel('yue', 'en')).toBe('Cantonese')
    expect(getLanguageLabel('zh', 'en')).toBe('Chinese')

    for (const entry of FILE_LANGUAGES) {
      const label = getLanguageLabel(entry.code, 'en')
      expect(label).not.toContain(`(${entry.code})`)
    }
  })

  it('localizes and sorts Whisper languages in Bahasa Indonesia via Intl.DisplayNames', () => {
    expect(getLanguageLabel('en', 'id')).toBe('Inggris')
    expect(getLanguageLabel('id', 'id')).toBe('Indonesia')
    expect(getLanguageLabel('ja', 'id')).toBe('Jepang')
    expect(getLanguageLabel('jw', 'id')).toBe('Jawa')
    expect(getLanguageLabel('yue', 'id')).toBe('Kanton')

    const sortedId = getSortedFileLanguages('id')
    expect(sortedId).toHaveLength(100)
    expect(sortedId[0]?.name).toBe('Afrikaans')

    const errorId = getLanguageModelError('yue', 'base', 'id')
    expect(errorId).toBe(
      'Kanton (yue) memerlukan large-v3 atau large-v3-turbo.',
    )
  })
})

describe('locale-aware file formatters', () => {
  it('formats file sizes with locale decimals and universal byte units', () => {
    expect(formatFileSize(512, 'en')).toBe('512 B')
    expect(formatFileSize(2048, 'en')).toBe('2.0 KB')
    expect(formatFileSize(2048, 'id')).toBe('2,0 KB')
    expect(formatFileSize(5 * 1024 * 1024, 'id')).toBe('5,0 MB')
    expect(formatFileSize(2 * 1024 * 1024 * 1024, 'id')).toBe('2,0 GB')
  })

  it('formats uploaded timestamps and status labels for the active locale', () => {
    const iso = '2026-01-15T10:30:00Z'
    expect(formatUploadedAt(iso, 'en')).not.toBe(formatUploadedAt(iso, 'id'))
    expect(getStatusLabel('queued', 'en')).toBe('Queued')
    expect(getStatusLabel('queued', 'id')).toBe('Antre')
    expect(getStatusLabel('completed', 'id')).toBe('Selesai')
  })
})

describe('resolveFileErrorMessage', () => {
  it('re-localizes persisted error codes immediately when locale changes and falls back to English detail', async () => {
    const file = {
      error_code: 'TRANSCRIPTION_CUDA_OOM',
      error_params: null,
      error_message:
        'GPU ran out of memory while transcribing this File. Try a smaller Transcription Model or retry.',
    }

    await i18n.changeLanguage('en')
    expect(resolveFileErrorMessage(file)).toContain('GPU ran out of memory')

    await i18n.changeLanguage('id')
    expect(resolveFileErrorMessage(file)).toContain('Memori GPU habis')

    const legacyFile = {
      error_code: null,
      error_params: null,
      error_message: 'Legacy failure message',
    }
    expect(resolveFileErrorMessage(legacyFile)).toBe('Legacy failure message')
  })
})
