import { describe, expect, it } from 'vitest'

import { FILE_LANGUAGES } from '../types/languages'
import { getLanguageLabel } from './file-format'

describe('getLanguageLabel', () => {
  it('returns clean English names for all 100 faster-whisper languages', () => {
    expect(FILE_LANGUAGES).toHaveLength(100)
    expect(getLanguageLabel('en')).toBe('English')
    expect(getLanguageLabel('id')).toBe('Indonesian')
    expect(getLanguageLabel('ja')).toBe('Japanese')
    expect(getLanguageLabel('jw')).toBe('Javanese')
    expect(getLanguageLabel('yue')).toBe('Cantonese')
    expect(getLanguageLabel('zh')).toBe('Chinese')

    for (const entry of FILE_LANGUAGES) {
      const label = getLanguageLabel(entry.code)
      expect(label).toBe(entry.name)
      expect(label).not.toContain(`(${entry.code})`)
    }
  })
})
