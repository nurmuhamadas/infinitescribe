import { ApiError } from '@/lib/http-client'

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
