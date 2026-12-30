export const LOCALE_STORAGE_KEY = 'infinitescribe-locale'

export const SUPPORTED_LOCALES = ['en', 'id'] as const

export type AppLocale = (typeof SUPPORTED_LOCALES)[number]

export const DEFAULT_LOCALE: AppLocale = 'en'

export const INTL_LOCALE_MAP: Record<AppLocale, string> = {
  en: 'en-US',
  id: 'id-ID',
}

export const LOCALE_LABELS: Record<AppLocale, string> = {
  en: 'English',
  id: 'Bahasa Indonesia',
}

export function isSupportedLocale(value: unknown): value is AppLocale {
  return value === 'en' || value === 'id'
}

export function detectBrowserLocale(): AppLocale {
  if (typeof navigator === 'undefined') {
    return DEFAULT_LOCALE
  }

  const candidates =
    navigator.languages.length > 0
      ? navigator.languages
      : navigator.language
        ? [navigator.language]
        : []

  for (const candidate of candidates) {
    const normalized = candidate.toLowerCase()
    if (normalized.startsWith('id')) {
      return 'id'
    }
    if (normalized.startsWith('en')) {
      return 'en'
    }
  }

  return DEFAULT_LOCALE
}

export function resolveInitialLocale(): AppLocale {
  try {
    const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY)
    if (isSupportedLocale(stored)) {
      return stored
    }
  } catch {
    // Ignore storage access errors (e.g. restricted browsing contexts).
  }

  return detectBrowserLocale()
}

export function persistLocale(locale: AppLocale): void {
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale)
  } catch {
    // Ignore storage write errors (e.g. restricted browsing contexts).
  }
}

export function getLocalizedDocsUrl(
  docsUrl: string,
  locale: AppLocale,
): string {
  const trimmed = docsUrl.replace(/\/+$/, '')

  if (locale === 'en') {
    return `${trimmed}/`
  }

  if (trimmed.endsWith('/docs')) {
    return `${trimmed.slice(0, -'/docs'.length)}/id/docs/`
  }

  return `${trimmed}/id/`
}
