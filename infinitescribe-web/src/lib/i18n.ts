export type WebLocale = 'en' | 'id'

export const SUPPORTED_LOCALES: readonly WebLocale[] = ['en', 'id']

export const LOCALE_LABELS: Record<WebLocale, { short: string; name: string }> =
  {
    en: { short: 'EN', name: 'English' },
    id: { short: 'ID', name: 'Bahasa Indonesia' },
  }

/**
 * Resolve a root-relative path to the requested locale without adding a prefix
 * for the default English locale.
 */
export function getLocalizedPath(pathname: string, locale: WebLocale): string {
  const clean = pathname.startsWith('/') ? pathname : `/${pathname}`
  const withoutIdPrefix =
    clean === '/id' || clean === '/id/'
      ? '/'
      : clean.startsWith('/id/')
        ? clean.slice(3)
        : clean

  if (locale === 'en') {
    return withoutIdPrefix === '' ? '/' : withoutIdPrefix
  }

  return withoutIdPrefix === '/' ? '/id/' : `/id${withoutIdPrefix}`
}
