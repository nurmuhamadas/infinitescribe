import { ApiError } from '@/lib/http-client'
import { i18n } from '@/lib/i18n'

export function extractApiDetail(body: unknown): string | null {
  if (
    typeof body === 'object' &&
    body !== null &&
    'detail' in body &&
    typeof body.detail === 'string' &&
    body.detail.trim().length > 0
  ) {
    return body.detail
  }
  return null
}

function extractApiErrorCode(body: unknown): {
  code: string
  params: Record<string, unknown>
} | null {
  if (
    typeof body !== 'object' ||
    body === null ||
    !('error_code' in body) ||
    typeof body.error_code !== 'string' ||
    body.error_code.trim().length === 0
  ) {
    return null
  }

  const rawParams = 'error_params' in body ? body.error_params : null
  const params =
    typeof rawParams === 'object' &&
    rawParams !== null &&
    !Array.isArray(rawParams)
      ? (rawParams as Record<string, unknown>)
      : {}

  return {
    code: body.error_code,
    params,
  }
}

export function resolveApiErrorMessage(body: unknown): string | null {
  const parsed = extractApiErrorCode(body)
  if (parsed !== null) {
    const key = `errors.codes.${parsed.code}`
    if (i18n.exists(key)) {
      const translated = i18n.t(key, { ...parsed.params, defaultValue: '' })
      if (translated.trim().length > 0) {
        return translated
      }
    }
  }
  return extractApiDetail(body)
}

export function mapApiMutationError(
  error: unknown,
  onClientError: (error: ApiError) => string,
  options: { preferServerDetail?: boolean } = {},
): string {
  if (error instanceof ApiError) {
    if (error.status >= 400 && error.status < 500) {
      return onClientError(error)
    }
    if (options.preferServerDetail) {
      const resolved = resolveApiErrorMessage(error.body)
      if (resolved !== null) {
        return resolved
      }
    }
    return i18n.t('errors.serverError')
  }
  return i18n.t('errors.networkError')
}
