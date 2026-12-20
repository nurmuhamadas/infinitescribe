import { beforeEach, describe, expect, it } from 'vitest'

import {
  DEFAULT_TRANSCRIPTION_DEFAULTS,
  readTranscriptionDefaults,
  TRANSCRIPTION_DEFAULTS_STORAGE_KEY,
  writeTranscriptionDefaults,
} from './transcription-defaults'

describe('transcription-defaults storage', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('defaults to auto model and en language when unset', () => {
    expect(readTranscriptionDefaults()).toEqual(DEFAULT_TRANSCRIPTION_DEFAULTS)
    expect(readTranscriptionDefaults()).toEqual({
      defaultModel: 'auto',
      defaultLanguage: 'en',
    })
  })

  it('persists and reads back valid defaultModel and defaultLanguage', () => {
    writeTranscriptionDefaults({
      defaultModel: 'small',
      defaultLanguage: 'id',
    })

    expect(readTranscriptionDefaults()).toEqual({
      defaultModel: 'small',
      defaultLanguage: 'id',
    })
    expect(
      JSON.parse(
        window.localStorage.getItem(TRANSCRIPTION_DEFAULTS_STORAGE_KEY) ?? '{}',
      ),
    ).toEqual({
      defaultModel: 'small',
      defaultLanguage: 'id',
    })
  })

  it('falls back to defaults when stored JSON is malformed', () => {
    window.localStorage.setItem(TRANSCRIPTION_DEFAULTS_STORAGE_KEY, '{not-json')

    expect(readTranscriptionDefaults()).toEqual(DEFAULT_TRANSCRIPTION_DEFAULTS)
  })

  it('falls back field-by-field when stored values are invalid', () => {
    window.localStorage.setItem(
      TRANSCRIPTION_DEFAULTS_STORAGE_KEY,
      JSON.stringify({
        defaultModel: 'nonexistent-model',
        defaultLanguage: 'id',
      }),
    )
    expect(readTranscriptionDefaults()).toEqual({
      defaultModel: 'auto',
      defaultLanguage: 'id',
    })

    window.localStorage.setItem(
      TRANSCRIPTION_DEFAULTS_STORAGE_KEY,
      JSON.stringify({ defaultModel: 'large-v3-turbo', defaultLanguage: 'fr' }),
    )
    expect(readTranscriptionDefaults()).toEqual({
      defaultModel: 'large-v3-turbo',
      defaultLanguage: 'en',
    })
  })
})
