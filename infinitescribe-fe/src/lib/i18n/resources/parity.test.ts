import { describe, expect, it } from 'vitest'

import { en } from './en'
import { id } from './id'

type LeafMap = Map<string, string>

function flattenStrings(
  record: Record<string, unknown>,
  prefix = '',
  output: LeafMap = new Map(),
): LeafMap {
  for (const [key, value] of Object.entries(record)) {
    const fullKey = prefix === '' ? key : `${prefix}.${key}`
    if (typeof value === 'string') {
      output.set(fullKey, value)
    } else if (typeof value === 'object' && value !== null) {
      flattenStrings(value as Record<string, unknown>, fullKey, output)
    } else {
      throw new Error(`Unexpected translation value at "${fullKey}"`)
    }
  }
  return output
}

function extractPlaceholders(value: string): string[] {
  return [...value.matchAll(/\{\{\s*([^}\s]+)\s*\}\}/g)]
    .map((match) => match[1] ?? '')
    .sort()
}

describe('translation catalog parity', () => {
  it('has identical key sets in en and id catalogs', () => {
    const enKeys = [...flattenStrings(en).keys()].sort()
    const idKeys = [...flattenStrings(id).keys()].sort()

    expect(idKeys).toEqual(enKeys)
  })

  it('has matching interpolation placeholders for every key', () => {
    const enMap = flattenStrings(en)
    const idMap = flattenStrings(id)

    const mismatches: string[] = []
    for (const [key, enValue] of enMap) {
      const idValue = idMap.get(key) ?? ''
      const enPlaceholders = extractPlaceholders(enValue)
      const idPlaceholders = extractPlaceholders(idValue)

      if (enPlaceholders.join(',') !== idPlaceholders.join(',')) {
        mismatches.push(
          `${key}: en=[${enPlaceholders.join(', ')}] id=[${idPlaceholders.join(', ')}]`,
        )
      }
    }

    expect(mismatches).toEqual([])
  })

  it('has non-empty translation values in both en and id catalogs', () => {
    const emptyEntries = [
      ...[...flattenStrings(en).entries()]
        .filter(([, value]) => value.trim() === '')
        .map(([key]) => `en.${key}`),
      ...[...flattenStrings(id).entries()]
        .filter(([, value]) => value.trim() === '')
        .map(([key]) => `id.${key}`),
    ]

    expect(emptyEntries).toEqual([])
  })

  it('uses friendly-professional "kamu" register without "Anda" in Indonesian copy', () => {
    const formalMatches = [...flattenStrings(id).entries()]
      .filter(([, value]) => /\banda\b/i.test(value))
      .map(([key]) => key)

    expect(formalMatches).toEqual([])
  })
})
