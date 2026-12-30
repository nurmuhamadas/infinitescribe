import {
  getActiveLocale,
  i18n,
  INTL_LOCALE_MAP,
  type AppLocale,
} from '@/lib/i18n'

import type { TranscriptionModel } from './file'

/**
 * Canonical 100-language catalog mirroring `faster_whisper.tokenizer._LANGUAGE_CODES`
 * (faster-whisper 1.2.1). Keep codes aligned with `infinitescribe-be/infinitescribe/schemas/file.py`.
 */
export const FILE_LANGUAGE_CODES = [
  'af',
  'am',
  'ar',
  'as',
  'az',
  'ba',
  'be',
  'bg',
  'bn',
  'bo',
  'br',
  'bs',
  'ca',
  'cs',
  'cy',
  'da',
  'de',
  'el',
  'en',
  'es',
  'et',
  'eu',
  'fa',
  'fi',
  'fo',
  'fr',
  'gl',
  'gu',
  'ha',
  'haw',
  'he',
  'hi',
  'hr',
  'ht',
  'hu',
  'hy',
  'id',
  'is',
  'it',
  'ja',
  'jw',
  'ka',
  'kk',
  'km',
  'kn',
  'ko',
  'la',
  'lb',
  'ln',
  'lo',
  'lt',
  'lv',
  'mg',
  'mi',
  'mk',
  'ml',
  'mn',
  'mr',
  'ms',
  'mt',
  'my',
  'ne',
  'nl',
  'nn',
  'no',
  'oc',
  'pa',
  'pl',
  'ps',
  'pt',
  'ro',
  'ru',
  'sa',
  'sd',
  'si',
  'sk',
  'sl',
  'sn',
  'so',
  'sq',
  'sr',
  'su',
  'sv',
  'sw',
  'ta',
  'te',
  'tg',
  'th',
  'tk',
  'tl',
  'tr',
  'tt',
  'uk',
  'ur',
  'uz',
  'vi',
  'yi',
  'yo',
  'zh',
  'yue',
] as const

export type FileLanguage = (typeof FILE_LANGUAGE_CODES)[number]

export interface FileLanguageOption {
  readonly code: FileLanguage
  readonly name: string
  readonly aliases?: readonly string[]
  readonly requiredModels?: readonly TranscriptionModel[]
}

export const CANTONESE_REQUIRED_MODELS: readonly TranscriptionModel[] = [
  'large-v3',
  'large-v3-turbo',
]

export function getLanguageModelHint(
  option: Pick<FileLanguageOption, 'requiredModels'>,
  locale: AppLocale = getActiveLocale(),
): string | null {
  if (option.requiredModels === undefined) {
    return null
  }
  const models = option.requiredModels.join(
    ` ${i18n.t('common.or', { lng: locale })} `,
  )
  return i18n.t('files.language.requiresModels', { models, lng: locale })
}

const RAW_FILE_LANGUAGES: readonly FileLanguageOption[] = [
  { code: 'af', name: 'Afrikaans' },
  { code: 'sq', name: 'Albanian' },
  { code: 'am', name: 'Amharic' },
  { code: 'ar', name: 'Arabic' },
  { code: 'hy', name: 'Armenian' },
  { code: 'as', name: 'Assamese' },
  { code: 'az', name: 'Azerbaijani' },
  { code: 'ba', name: 'Bashkir' },
  { code: 'eu', name: 'Basque' },
  { code: 'be', name: 'Belarusian' },
  { code: 'bn', name: 'Bengali' },
  { code: 'bs', name: 'Bosnian' },
  { code: 'br', name: 'Breton' },
  { code: 'bg', name: 'Bulgarian' },
  { code: 'my', name: 'Burmese' },
  {
    code: 'yue',
    name: 'Cantonese',
    requiredModels: CANTONESE_REQUIRED_MODELS,
  },
  { code: 'ca', name: 'Catalan' },
  { code: 'zh', name: 'Chinese' },
  { code: 'hr', name: 'Croatian' },
  { code: 'cs', name: 'Czech' },
  { code: 'da', name: 'Danish' },
  { code: 'nl', name: 'Dutch' },
  { code: 'en', name: 'English' },
  { code: 'et', name: 'Estonian' },
  { code: 'fo', name: 'Faroese' },
  { code: 'fi', name: 'Finnish' },
  { code: 'fr', name: 'French' },
  { code: 'gl', name: 'Galician' },
  { code: 'ka', name: 'Georgian' },
  { code: 'de', name: 'German' },
  { code: 'el', name: 'Greek' },
  { code: 'gu', name: 'Gujarati' },
  { code: 'ht', name: 'Haitian Creole' },
  { code: 'ha', name: 'Hausa' },
  { code: 'haw', name: 'Hawaiian' },
  { code: 'he', name: 'Hebrew' },
  { code: 'hi', name: 'Hindi' },
  { code: 'hu', name: 'Hungarian' },
  { code: 'is', name: 'Icelandic' },
  { code: 'id', name: 'Indonesian' },
  { code: 'it', name: 'Italian' },
  { code: 'ja', name: 'Japanese' },
  { code: 'jw', name: 'Javanese', aliases: ['jv'] },
  { code: 'kn', name: 'Kannada' },
  { code: 'kk', name: 'Kazakh' },
  { code: 'km', name: 'Khmer' },
  { code: 'ko', name: 'Korean' },
  { code: 'lo', name: 'Lao' },
  { code: 'la', name: 'Latin' },
  { code: 'lv', name: 'Latvian' },
  { code: 'ln', name: 'Lingala' },
  { code: 'lt', name: 'Lithuanian' },
  { code: 'lb', name: 'Luxembourgish' },
  { code: 'mk', name: 'Macedonian' },
  { code: 'mg', name: 'Malagasy' },
  { code: 'ms', name: 'Malay' },
  { code: 'ml', name: 'Malayalam' },
  { code: 'mt', name: 'Maltese' },
  { code: 'mi', name: 'Maori' },
  { code: 'mr', name: 'Marathi' },
  { code: 'mn', name: 'Mongolian' },
  { code: 'ne', name: 'Nepali' },
  { code: 'no', name: 'Norwegian' },
  { code: 'nn', name: 'Norwegian Nynorsk' },
  { code: 'oc', name: 'Occitan' },
  { code: 'ps', name: 'Pashto' },
  { code: 'fa', name: 'Persian' },
  { code: 'pl', name: 'Polish' },
  { code: 'pt', name: 'Portuguese' },
  { code: 'pa', name: 'Punjabi' },
  { code: 'ro', name: 'Romanian' },
  { code: 'ru', name: 'Russian' },
  { code: 'sa', name: 'Sanskrit' },
  { code: 'sr', name: 'Serbian' },
  { code: 'sn', name: 'Shona' },
  { code: 'sd', name: 'Sindhi' },
  { code: 'si', name: 'Sinhala' },
  { code: 'sk', name: 'Slovak' },
  { code: 'sl', name: 'Slovenian' },
  { code: 'so', name: 'Somali' },
  { code: 'es', name: 'Spanish' },
  { code: 'su', name: 'Sundanese' },
  { code: 'sw', name: 'Swahili' },
  { code: 'sv', name: 'Swedish' },
  { code: 'tl', name: 'Tagalog' },
  { code: 'tg', name: 'Tajik' },
  { code: 'ta', name: 'Tamil' },
  { code: 'tt', name: 'Tatar' },
  { code: 'te', name: 'Telugu' },
  { code: 'th', name: 'Thai' },
  { code: 'bo', name: 'Tibetan' },
  { code: 'tr', name: 'Turkish' },
  { code: 'tk', name: 'Turkmen' },
  { code: 'uk', name: 'Ukrainian' },
  { code: 'ur', name: 'Urdu' },
  { code: 'uz', name: 'Uzbek' },
  { code: 'vi', name: 'Vietnamese' },
  { code: 'cy', name: 'Welsh' },
  { code: 'yi', name: 'Yiddish' },
  { code: 'yo', name: 'Yoruba' },
]

/** All 100 supported languages sorted alphabetically by English name. */
export const FILE_LANGUAGES: readonly FileLanguageOption[] = [
  ...RAW_FILE_LANGUAGES,
].sort((a, b) => a.name.localeCompare(b.name))

export const FILE_LANGUAGE_BY_CODE: ReadonlyMap<
  FileLanguage,
  FileLanguageOption
> = new Map(FILE_LANGUAGES.map((entry) => [entry.code, entry]))

export const MOST_USED_LANGUAGE_CODES: readonly FileLanguage[] = [
  'en',
  'id',
  'es',
  'zh',
  'ja',
  'ko',
  'fr',
  'de',
  'pt',
  'ar',
  'hi',
]

export const MOST_USED_FILE_LANGUAGES: readonly FileLanguageOption[] =
  MOST_USED_LANGUAGE_CODES.map((code) => {
    const entry = FILE_LANGUAGE_BY_CODE.get(code)
    if (entry === undefined) {
      throw new Error(`Missing language catalog entry for code: ${code}`)
    }
    return entry
  })

const displayNamesCache = new Map<AppLocale, Intl.DisplayNames | null>()

function getLanguageDisplayNames(locale: AppLocale): Intl.DisplayNames | null {
  const cached = displayNamesCache.get(locale)
  if (cached !== undefined) {
    return cached
  }
  if (typeof Intl === 'undefined' || typeof Intl.DisplayNames !== 'function') {
    displayNamesCache.set(locale, null)
    return null
  }
  try {
    const instance = new Intl.DisplayNames([INTL_LOCALE_MAP[locale]], {
      type: 'language',
    })
    displayNamesCache.set(locale, instance)
    return instance
  } catch {
    displayNamesCache.set(locale, null)
    return null
  }
}

export function getLocalizedLanguageName(
  option: Pick<FileLanguageOption, 'code' | 'name' | 'aliases'>,
  locale: AppLocale = getActiveLocale(),
): string {
  const displayNames = getLanguageDisplayNames(locale)
  if (displayNames !== null) {
    const candidates = [option.code, ...(option.aliases ?? [])]
    for (const candidate of candidates) {
      try {
        const resolved = displayNames.of(candidate)
        if (
          resolved !== undefined &&
          resolved.trim().length > 0 &&
          resolved.toLowerCase() !== candidate.toLowerCase()
        ) {
          return resolved
        }
      } catch {
        // Try next alias or fall back to the English catalog name.
      }
    }
  }
  return option.name
}

export function getSortedFileLanguages(
  locale: AppLocale = getActiveLocale(),
): FileLanguageOption[] {
  const collatorLocale = INTL_LOCALE_MAP[locale]
  return [...RAW_FILE_LANGUAGES]
    .map((entry) => ({
      ...entry,
      name: getLocalizedLanguageName(entry, locale),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, collatorLocale))
}

export function getMostUsedFileLanguages(
  locale: AppLocale = getActiveLocale(),
): FileLanguageOption[] {
  return MOST_USED_FILE_LANGUAGES.map((entry) => ({
    ...entry,
    name: getLocalizedLanguageName(entry, locale),
  }))
}

export function formatLanguageOptionLabel(
  option: Pick<FileLanguageOption, 'name' | 'code'>,
): string {
  return `${option.name} (${option.code})`
}

export function isLanguageCompatibleWithModel(
  language: FileLanguage,
  model: TranscriptionModel | 'auto' | null,
): boolean {
  if (model === null || model === 'auto') {
    return true
  }
  const entry = FILE_LANGUAGE_BY_CODE.get(language)
  if (entry?.requiredModels === undefined) {
    return true
  }
  return entry.requiredModels.includes(model)
}

export function getLanguageModelError(
  language: FileLanguage,
  model: TranscriptionModel | 'auto' | null,
  locale: AppLocale = getActiveLocale(),
): string | null {
  if (isLanguageCompatibleWithModel(language, model)) {
    return null
  }
  const entry = FILE_LANGUAGE_BY_CODE.get(language)
  if (entry?.requiredModels === undefined) {
    return null
  }
  const localizedEntry = {
    ...entry,
    name: getLocalizedLanguageName(entry, locale),
  }
  const models = entry.requiredModels.join(
    ` ${i18n.t('common.or', { lng: locale })} `,
  )
  return i18n.t('files.language.modelIncompatibleError', {
    language: formatLanguageOptionLabel(localizedEntry),
    models,
    lng: locale,
  })
}
