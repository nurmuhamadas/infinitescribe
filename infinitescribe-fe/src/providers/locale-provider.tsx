import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { I18nextProvider } from 'react-i18next'

import {
  i18n,
  INTL_LOCALE_MAP,
  persistLocale,
  resolveInitialLocale,
  syncDocumentLocale,
  type AppLocale,
} from '@/lib/i18n'

import { LocaleContext, type LocaleContextValue } from './locale-context'

export interface LocaleProviderProps {
  children: ReactNode
}

export function LocaleProvider({ children }: LocaleProviderProps) {
  const [locale, setLocaleState] = useState<AppLocale>(resolveInitialLocale)

  useEffect(() => {
    if (i18n.language !== locale) {
      void i18n.changeLanguage(locale)
    }
    syncDocumentLocale(locale)
  }, [locale])

  const setLocale = useCallback((nextLocale: AppLocale) => {
    setLocaleState(nextLocale)
    persistLocale(nextLocale)
    void i18n.changeLanguage(nextLocale)
    syncDocumentLocale(nextLocale)
  }, [])

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      intlLocale: INTL_LOCALE_MAP[locale],
      setLocale,
    }),
    [locale, setLocale],
  )

  return (
    <I18nextProvider i18n={i18n}>
      <LocaleContext value={value}>{children}</LocaleContext>
    </I18nextProvider>
  )
}
