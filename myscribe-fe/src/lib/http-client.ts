import { appConfig } from '@/config/env'

export type QueryParameterValue = string | number | boolean

export type QueryParameterInput = QueryParameterValue | null | undefined

export type QueryParameters =
  | URLSearchParams
  | Record<string, QueryParameterInput | readonly QueryParameterValue[]>

export interface RequestOptions extends RequestInit {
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

export async function readBody(response: Response): Promise<unknown> {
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
      const values: readonly QueryParameterInput[] = Array.isArray(value)
        ? value
        : [value]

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

  constructor(baseUrl = '') {
    this.#baseUrl = baseUrl
  }

  async request<T = unknown>(
    path: string,
    options: RequestOptions = {},
  ): Promise<T> {
    const { baseUrl = this.#baseUrl, searchParams, headers, ...init } = options
    const requestHeaders = new Headers(headers)
    requestHeaders.set('Accept', 'application/json')

    const response = await globalThis.fetch(
      buildUrl(path, baseUrl, searchParams),
      {
        ...init,
        headers: requestHeaders,
      },
    )
    const responseBody = await readBody(response)

    if (!response.ok) {
      throw new ApiError(response, responseBody)
    }

    if (response.status === 204) {
      return undefined as T
    }

    if (responseBody === undefined) {
      throw new Error(`Expected a response body from ${response.url}`)
    }

    return responseBody as T
  }

  private sendBody<T>(
    method: 'POST' | 'PATCH',
    path: string,
    body?: unknown,
    options: RequestOptions = {},
  ): Promise<T> {
    const requestHeaders = new Headers(options.headers)
    let serializedBody = options.body

    if (body instanceof FormData) {
      requestHeaders.delete('Content-Type')
      serializedBody = body
    } else if (body !== undefined) {
      if (!requestHeaders.has('Content-Type')) {
        requestHeaders.set('Content-Type', 'application/json')
      }
      serializedBody = JSON.stringify(body)
    }

    return this.request<T>(path, {
      ...options,
      method,
      headers: requestHeaders,
      ...(serializedBody !== undefined ? { body: serializedBody } : {}),
    })
  }

  get<T = unknown>(path: string, options: RequestOptions = {}): Promise<T> {
    return this.request<T>(path, { ...options, method: 'GET' })
  }

  post<T = unknown>(
    path: string,
    body?: unknown,
    options: RequestOptions = {},
  ): Promise<T> {
    return this.sendBody<T>('POST', path, body, options)
  }

  patch<T = unknown>(
    path: string,
    body?: unknown,
    options: RequestOptions = {},
  ): Promise<T> {
    return this.sendBody<T>('PATCH', path, body, options)
  }

  delete<T = void>(path: string, options: RequestOptions = {}): Promise<T> {
    return this.request<T>(path, { ...options, method: 'DELETE' })
  }
}

/** Shared client pointed at the versioned API base URL from the app config. */
export const httpClient = new HttpClient(appConfig.apiBaseUrl)
