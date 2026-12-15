import { ApiError } from '@/lib/http-client'

const SERVER_ERROR_MESSAGE =
  'Something went wrong on our end. Try again in a moment.'
const NETWORK_ERROR_MESSAGE =
  'Unable to reach the server. Check your connection and try again.'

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

const mapMutationError = (
  error: unknown,
  onClientError: (error: ApiError) => string,
): string => {
  if (error instanceof ApiError) {
    if (error.status >= 400 && error.status < 500) {
      return onClientError(error)
    }
    return SERVER_ERROR_MESSAGE
  }
  return NETWORK_ERROR_MESSAGE
}

/** Map a project mutation error into a user-facing message. */
export function getProjectMutationErrorMessage(
  error: unknown,
  clientErrorMessage: string,
): string {
  return mapMutationError(error, () => clientErrorMessage)
}

/** Map a folder mutation error into a user-facing message, surfacing 409 conflicts clearly. */
export function getFolderMutationErrorMessage(
  error: unknown,
  fallbackClientMessage: string,
): string {
  return mapMutationError(error, (apiError) => {
    if (apiError.status === 409) {
      return (
        extractApiDetail(apiError.body) ??
        'A folder with this name already exists in this location.'
      )
    }
    return extractApiDetail(apiError.body) ?? fallbackClientMessage
  })
}
