import { ApiError } from '@/lib/http-client'

const extractApiDetail = (body: unknown): string | null => {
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

/** Map a project mutation error into a user-facing message. */
export function getProjectMutationErrorMessage(
  error: unknown,
  clientErrorMessage: string,
): string {
  if (error instanceof ApiError) {
    if (error.status >= 400 && error.status < 500) {
      return clientErrorMessage
    }
    return 'Something went wrong on our end. Try again in a moment.'
  }
  return 'Unable to reach the server. Check your connection and try again.'
}

/** Map a folder mutation error into a user-facing message, surfacing 409 conflicts clearly. */
export function getFolderMutationErrorMessage(
  error: unknown,
  fallbackClientMessage: string,
): string {
  if (error instanceof ApiError) {
    if (error.status === 409) {
      return (
        extractApiDetail(error.body) ??
        'A folder with this name already exists in this location.'
      )
    }
    if (error.status >= 400 && error.status < 500) {
      return extractApiDetail(error.body) ?? fallbackClientMessage
    }
    return 'Something went wrong on our end. Try again in a moment.'
  }
  return 'Unable to reach the server. Check your connection and try again.'
}
