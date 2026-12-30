import { isRouteErrorResponse } from 'react-router'

import { i18n } from '@/lib/i18n'

export function describeRouteError(error: unknown): string {
  if (isRouteErrorResponse(error)) {
    return `${String(error.status)} ${error.statusText}`
  }

  if (error instanceof Error) {
    return error.message
  }

  return i18n.t('routeError.unexpected')
}
