import i18next from 'i18next'
import { initReactI18next } from 'react-i18next'

import {
  DEFAULT_LOCALE,
  isSupportedLocale,
  resolveInitialLocale,
  SUPPORTED_LOCALES,
  type AppLocale,
} from './locales'
import { en } from './resources/en'
import { id } from './resources/id'

export const i18n = i18next.createInstance()

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    id: { translation: id },
  },
  lng: resolveInitialLocale(),
  fallbackLng: DEFAULT_LOCALE,
  supportedLngs: [...SUPPORTED_LOCALES],
  interpolation: {
    escapeValue: false,
  },
})

export function getActiveLocale(): AppLocale {
  return isSupportedLocale(i18n.language) ? i18n.language : DEFAULT_LOCALE
}

export function syncDocumentLocale(locale: AppLocale): void {
  if (typeof document === 'undefined') {
    return
  }

  document.documentElement.lang = locale
  document.title = i18n.t('meta.title', { lng: locale })
}
