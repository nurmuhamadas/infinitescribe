import { i18n } from '@/lib/i18n'
import { mapApiMutationError, resolveApiErrorMessage } from '@/utils/api-error'

/** Map a project mutation error into a user-facing message. */
export function getProjectMutationErrorMessage(
  error: unknown,
  clientErrorMessage: string,
): string {
  return mapApiMutationError(
    error,
    (apiError) => resolveApiErrorMessage(apiError.body) ?? clientErrorMessage,
  )
}

/** Map a folder mutation error into a user-facing message, surfacing 409 conflicts clearly. */
export function getFolderMutationErrorMessage(
  error: unknown,
  fallbackClientMessage: string,
): string {
  return mapApiMutationError(error, (apiError) => {
    if (apiError.status === 409) {
      return (
        resolveApiErrorMessage(apiError.body) ??
        i18n.t('folders.dialogs.duplicateNameFallback')
      )
    }
    return resolveApiErrorMessage(apiError.body) ?? fallbackClientMessage
  })
}

/** Map a file move mutation error into a user-facing message. */
export function getFileMoveErrorMessage(
  error: unknown,
  fallbackClientMessage?: string,
): string {
  return mapApiMutationError(
    error,
    (apiError) =>
      resolveApiErrorMessage(apiError.body) ??
      fallbackClientMessage ??
      i18n.t('folders.dialogs.moveFileErrorFallback'),
  )
}
