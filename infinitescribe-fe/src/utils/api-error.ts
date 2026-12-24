import { ApiError } from '@/lib/http-client'

export const SERVER_ERROR_MESSAGE =
  'Something went wrong on our end. Try again in a moment.'
export const NETWORK_ERROR_MESSAGE =
  'Unable to reach the server. Check your connection and try again.'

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
      const detail = extractApiDetail(error.body)
      if (detail !== null) {
        return detail
      }
    }
    return SERVER_ERROR_MESSAGE
  }
  return NETWORK_ERROR_MESSAGE
}
