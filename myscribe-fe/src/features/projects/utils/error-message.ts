import { extractApiDetail, mapApiMutationError } from '@/utils/api-error'

/** Map a project mutation error into a user-facing message. */
export function getProjectMutationErrorMessage(
  error: unknown,
  clientErrorMessage: string,
): string {
  return mapApiMutationError(error, () => clientErrorMessage)
}

/** Map a folder mutation error into a user-facing message, surfacing 409 conflicts clearly. */
export function getFolderMutationErrorMessage(
  error: unknown,
  fallbackClientMessage: string,
): string {
  return mapApiMutationError(error, (apiError) => {
    if (apiError.status === 409) {
      return (
        extractApiDetail(apiError.body) ??
        'A folder with this name already exists in this location.'
      )
    }
    return extractApiDetail(apiError.body) ?? fallbackClientMessage
  })
}

/** Map a file move mutation error into a user-facing message. */
export function getFileMoveErrorMessage(
  error: unknown,
  fallbackClientMessage = 'Could not move this file. Please try again.',
): string {
  return mapApiMutationError(
    error,
    (apiError) => extractApiDetail(apiError.body) ?? fallbackClientMessage,
  )
}
