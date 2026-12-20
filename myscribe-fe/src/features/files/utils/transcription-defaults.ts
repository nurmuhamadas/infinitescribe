import {
  FILE_LANGUAGE_OPTIONS,
  TRANSCRIPTION_MODELS,
  type FileLanguage,
  type TranscriptionModel,
} from '../types/file'

export const TRANSCRIPTION_DEFAULTS_STORAGE_KEY =
  'myscribe-transcription-defaults'

export type DefaultTranscriptionModel = 'auto' | TranscriptionModel

export interface TranscriptionDefaults {
  defaultModel: DefaultTranscriptionModel
  defaultLanguage: FileLanguage
}

export const DEFAULT_TRANSCRIPTION_DEFAULTS: TranscriptionDefaults = {
  defaultModel: 'auto',
  defaultLanguage: 'en',
}

const VALID_MODELS = new Set<string>(['auto', ...TRANSCRIPTION_MODELS])
const VALID_LANGUAGES = new Set<string>(
  FILE_LANGUAGE_OPTIONS.map((option) => option.value),
)

const isDefaultTranscriptionModel = (
  value: unknown,
): value is DefaultTranscriptionModel =>
  typeof value === 'string' && VALID_MODELS.has(value)

const isFileLanguage = (value: unknown): value is FileLanguage =>
  typeof value === 'string' && VALID_LANGUAGES.has(value)

export const readTranscriptionDefaults = (): TranscriptionDefaults => {
  try {
    const raw = window.localStorage.getItem(TRANSCRIPTION_DEFAULTS_STORAGE_KEY)
    if (raw === null) {
      return { ...DEFAULT_TRANSCRIPTION_DEFAULTS }
    }

    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) {
      return { ...DEFAULT_TRANSCRIPTION_DEFAULTS }
    }

    const record = parsed as Record<string, unknown>
    const rawDefaultModel = record['defaultModel']
    const rawDefaultLanguage = record['defaultLanguage']
    return {
      defaultModel: isDefaultTranscriptionModel(rawDefaultModel)
        ? rawDefaultModel
        : DEFAULT_TRANSCRIPTION_DEFAULTS.defaultModel,
      defaultLanguage: isFileLanguage(rawDefaultLanguage)
        ? rawDefaultLanguage
        : DEFAULT_TRANSCRIPTION_DEFAULTS.defaultLanguage,
    }
  } catch {
    return { ...DEFAULT_TRANSCRIPTION_DEFAULTS }
  }
}

export const writeTranscriptionDefaults = (
  defaults: TranscriptionDefaults,
): void => {
  try {
    window.localStorage.setItem(
      TRANSCRIPTION_DEFAULTS_STORAGE_KEY,
      JSON.stringify(defaults),
    )
  } catch {
    // Ignore storage write errors (e.g. restricted browsing contexts).
  }
}
