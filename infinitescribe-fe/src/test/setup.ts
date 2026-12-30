import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

import { DEFAULT_LOCALE, i18n } from '@/lib/i18n'

afterEach(() => {
  cleanup()
  window.localStorage.clear()
  void i18n.changeLanguage(DEFAULT_LOCALE)
  document.documentElement.lang = DEFAULT_LOCALE
})
