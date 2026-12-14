const DEFAULT_API_BASE_URL = '/api/v1'

export interface AppConfig {
  /** Root of the versioned API. Domain features build requests from here. */
  readonly apiBaseUrl: string
  /** Origin of the backend, or an empty string when the API base is root-relative. */
  readonly apiOrigin: string
}

function toOrigin(baseUrl: string): string {
  if (baseUrl.startsWith('/')) {
    return ''
  }

  try {
    return new URL(baseUrl).origin
  } catch {
    return ''
  }
}

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? DEFAULT_API_BASE_URL

export const appConfig: AppConfig = {
  apiBaseUrl,
  apiOrigin: toOrigin(apiBaseUrl),
}
