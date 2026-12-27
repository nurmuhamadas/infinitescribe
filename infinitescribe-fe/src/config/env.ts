const DEFAULT_API_BASE_URL = '/api/v1'
const DEFAULT_DOCS_URL = 'https://infinitescribe.nurmuhamadas.dev/docs'

export interface AppConfig {
  /** Root of the versioned API. Domain features build requests from here. */
  readonly apiBaseUrl: string
  /** Origin of the backend, or an empty string when the API base is root-relative. */
  readonly apiOrigin: string
  /** URL for the external InfiniteScribe documentation site. */
  readonly docsUrl: string
}

function toOrigin(baseUrl: string): string {
  if (baseUrl.startsWith('/')) {
    return ''
  }

  try {
    return new URL(baseUrl).origin
  } catch {
    throw new Error(
      `VITE_API_BASE_URL must be root-relative or an absolute URL. Received "${baseUrl}".`,
    )
  }
}

function resolveEnv(value: string | undefined, fallback: string): string {
  const trimmed = value?.trim()
  return trimmed === undefined || trimmed === '' ? fallback : trimmed
}

const apiBaseUrl = resolveEnv(
  import.meta.env.VITE_API_BASE_URL,
  DEFAULT_API_BASE_URL,
)

const docsUrl = resolveEnv(import.meta.env.VITE_DOCS_URL, DEFAULT_DOCS_URL)

export const appConfig: AppConfig = {
  apiBaseUrl,
  apiOrigin: toOrigin(apiBaseUrl),
  docsUrl,
}
