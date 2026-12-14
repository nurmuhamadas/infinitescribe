import { appConfig } from '@/config/env'

export type QueryParameterValue = string | number | boolean

export type QueryParameters =
  | URLSearchParams
  | Record<
      string,
      QueryParameterValue | null | undefined | readonly QueryParameterValue[]
    >

export interface HttpClientOptions {
  /** Base URL for every request. An absolute or root-relative value is allowed. */
  baseUrl?: string
  headers?: HeadersInit
  fetch?: typeof globalThis.fetch
}

export interface RequestOptions extends Omit<
  RequestInit,
  'body' | 'headers' | 'method'
> {
  headers?: HeadersInit
  /** JSON request body. Sets `Content-Type: application/json`. */
  json?: unknown
  method?: string
  /** Query string parameters. `null` and `undefined` values are skipped. */
  searchParams?: QueryParameters
  /** Overrides the client base URL for this request. */
  baseUrl?: string
}

/** Raised for every non-success response, carrying the status and parsed body. */
export class ApiError extends Error {
  readonly status: number
  readonly body: unknown

  constructor(response: Response, body: unknown) {
    super(`Request failed with status ${String(response.status)}`)
    this.name = 'ApiError'
    this.status = response.status
    this.body = body
  }
}

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text()

  if (text === '') {
    return undefined
  }

  const contentType = response.headers.get('content-type') ?? ''
  if (!contentType.includes('application/json')) {
    return text
  }

  try {
    return JSON.parse(text) as unknown
  } catch {
    return text
  }
}

function buildUrl(
  path: string,
  baseUrl: string,
  searchParams?: QueryParameters,
): string {
  const normalizedBase = baseUrl.replace(/\/+$/, '')
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const query = new URLSearchParams()

  if (searchParams instanceof URLSearchParams) {
    searchParams.forEach((value, key) => {
      query.append(key, value)
    })
  } else if (searchParams !== undefined) {
    for (const [key, value] of Object.entries(searchParams)) {
      const values: readonly (QueryParameterValue | null | undefined)[] =
        Array.isArray(value) ? value : [value]

      for (const item of values) {
        if (item === undefined || item === null) {
          continue
        }

        query.append(key, String(item))
      }
    }
  }

  const search = query.toString()
  return search === ''
    ? `${normalizedBase}${normalizedPath}`
    : `${normalizedBase}${normalizedPath}?${search}`
}

export class HttpClient {
  readonly #baseUrl: string
  readonly #defaultHeaders: HeadersInit | undefined
  readonly #fetch: typeof globalThis.fetch

  constructor({
    baseUrl = '',
    headers,
    fetch: fetchImplementation,
  }: HttpClientOptions = {}) {
    this.#baseUrl = baseUrl
    this.#defaultHeaders = headers
    this.#fetch = (fetchImplementation ?? globalThis.fetch).bind(globalThis)
  }

  async request<T = unknown>(
    path: string,
    options: RequestOptions = {},
  ): Promise<T> {
    const {
      baseUrl = this.#baseUrl,
      json,
      searchParams,
      headers,
      ...init
    } = options
    const requestHeaders = new Headers(this.#defaultHeaders)
    new Headers(headers).forEach((value, key) => {
      requestHeaders.set(key, value)
    })
    requestHeaders.set('Accept', 'application/json')

    const body = json === undefined ? undefined : JSON.stringify(json)
    if (body !== undefined) {
      requestHeaders.set('Content-Type', 'application/json')
    }

    const response = await this.#fetch(buildUrl(path, baseUrl, searchParams), {
      ...init,
      headers: requestHeaders,
      ...(body === undefined ? {} : { body }),
    })
    const responseBody = await readBody(response)

    if (!response.ok) {
      throw new ApiError(response, responseBody)
    }

    return responseBody as T
  }

  get<T = unknown>(
    path: string,
    options: Omit<RequestOptions, 'method'> = {},
  ): Promise<T> {
    return this.request<T>(path, { ...options, method: 'GET' })
  }

  post<T = unknown>(
    path: string,
    options: Omit<RequestOptions, 'method'> = {},
  ): Promise<T> {
    return this.request<T>(path, { ...options, method: 'POST' })
  }

  put<T = unknown>(
    path: string,
    options: Omit<RequestOptions, 'method'> = {},
  ): Promise<T> {
    return this.request<T>(path, { ...options, method: 'PUT' })
  }

  patch<T = unknown>(
    path: string,
    options: Omit<RequestOptions, 'method'> = {},
  ): Promise<T> {
    return this.request<T>(path, { ...options, method: 'PATCH' })
  }

  delete<T = unknown>(
    path: string,
    options: Omit<RequestOptions, 'method'> = {},
  ): Promise<T> {
    return this.request<T>(path, { ...options, method: 'DELETE' })
  }
}

/** Shared client pointed at the versioned API base URL from the app config. */
export const httpClient = new HttpClient({ baseUrl: appConfig.apiBaseUrl })
