import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router'

export interface QueryParamCodec<T> {
  readonly defaultValue: T
  parse(raw: string | null): T
  serialize(value: T): string | null
}

export type QueryStateValues<
  TSchema extends Record<string, QueryParamCodec<unknown>>,
> = {
  [K in keyof TSchema]: TSchema[K] extends QueryParamCodec<infer T> ? T : never
}

/** Creates a string (or nullable string) query-parameter codec. */
export function stringParam(defaultValue: string): QueryParamCodec<string>
export function stringParam(defaultValue: null): QueryParamCodec<string | null>
export function stringParam(
  defaultValue: string | null,
): QueryParamCodec<string | null> {
  return {
    defaultValue,
    parse: (raw) => (raw === null || raw === '' ? defaultValue : raw),
    serialize: (value) =>
      value === null || value === '' || value === defaultValue ? null : value,
  }
}

/** Creates a typed enum query-parameter codec that falls back to `defaultValue`. */
export function enumParam<const T extends readonly string[]>(
  allowed: T,
  defaultValue: T[number],
): QueryParamCodec<T[number]> {
  const allowedSet = new Set<string>(allowed)
  return {
    defaultValue,
    parse: (raw) => (raw !== null && allowedSet.has(raw) ? raw : defaultValue),
    serialize: (value) => (value === defaultValue ? null : value),
  }
}

/**
 * Reads and writes typed URL search parameters backed by React Router.
 * Writes always use `replace` history semantics and omit default values.
 */
export function useQueryState<
  TSchema extends Record<string, QueryParamCodec<unknown>>,
>(
  schema: TSchema,
): readonly [
  QueryStateValues<TSchema>,
  (patch: Partial<QueryStateValues<TSchema>>) => void,
  () => void,
] {
  const [searchParams, setSearchParams] = useSearchParams()

  const values = useMemo(() => {
    const result = {} as QueryStateValues<TSchema>
    for (const key of Object.keys(schema) as (keyof TSchema)[]) {
      const codec = schema[key]
      if (codec !== undefined) {
        result[key] = codec.parse(
          searchParams.get(String(key)),
        ) as QueryStateValues<TSchema>[typeof key]
      }
    }
    return result
  }, [schema, searchParams])

  const setValues = useCallback(
    (patch: Partial<QueryStateValues<TSchema>>) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          for (const key of Object.keys(patch) as (keyof TSchema)[]) {
            const codec = schema[key]
            if (codec === undefined) {
              continue
            }
            const value: unknown = patch[key]
            const serialized =
              value === undefined ? null : codec.serialize(value)
            if (serialized === null) {
              next.delete(String(key))
            } else {
              next.set(String(key), serialized)
            }
          }
          return next
        },
        { replace: true },
      )
    },
    [schema, setSearchParams],
  )

  const reset = useCallback(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        for (const key of Object.keys(schema)) {
          next.delete(key)
        }
        return next
      },
      { replace: true },
    )
  }, [schema, setSearchParams])

  return [values, setValues, reset] as const
}
