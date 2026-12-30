import { createContext, use } from 'react'

import type { AppLocale } from '@/lib/i18n'

export interface LocaleContextValue {
  locale: AppLocale
  intlLocale: string
  setLocale: (locale: AppLocale) => void
}

export const LocaleContext = createContext<LocaleContextValue | null>(null)

export function useLocale(): LocaleContextValue {
  const context = use(LocaleContext)
  if (context === null) {
    throw new Error('useLocale must be used within a LocaleProvider')
  }
  return context
}
