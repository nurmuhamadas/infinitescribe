import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { LANDING_COPY, interpolate } from './landing-copy.ts'

function extractPlaceholders(value: string): string[] {
  return [...value.matchAll(/\{([a-zA-Z0-9_]+)\}/g)]
    .map((match) => match[1])
    .sort()
}

function assertDeepKeyParity(
  enVal: unknown,
  idVal: unknown,
  path: string,
  options?: { allowDifferentArrayLength?: readonly string[] },
): void {
  if (typeof enVal === 'string') {
    assert.equal(typeof idVal, 'string', `Expected string at ${path}`)
    assert.ok(
      (idVal as string).trim().length > 0,
      `Expected non-empty Indonesian copy at ${path}`,
    )
    assert.deepEqual(
      extractPlaceholders(idVal as string),
      extractPlaceholders(enVal),
      `Placeholder mismatch at ${path}`,
    )
    assert.doesNotMatch(
      idVal as string,
      /\bAnda\b/,
      `Indonesian copy must use "kamu" register (no "Anda") at ${path}`,
    )
    return
  }

  if (typeof enVal === 'number' || typeof enVal === 'boolean') {
    assert.equal(typeof idVal, typeof enVal, `Type mismatch at ${path}`)
    return
  }

  if (Array.isArray(enVal)) {
    assert.ok(Array.isArray(idVal), `Expected array at ${path}`)
    if (!options?.allowDifferentArrayLength?.includes(path)) {
      assert.equal(
        idVal.length,
        enVal.length,
        `Array length mismatch at ${path}: en=${enVal.length}, id=${idVal.length}`,
      )
    }
    const count = Math.min(enVal.length, idVal.length)
    for (let i = 0; i < count; i += 1) {
      assertDeepKeyParity(enVal[i], idVal[i], `${path}[${i}]`, options)
    }
    return
  }

  if (enVal !== null && typeof enVal === 'object') {
    assert.ok(
      idVal !== null && typeof idVal === 'object' && !Array.isArray(idVal),
      `Expected object at ${path}`,
    )
    const enKeys = Object.keys(enVal).sort()
    const idKeys = Object.keys(idVal as Record<string, unknown>).sort()
    assert.deepEqual(idKeys, enKeys, `Object key mismatch at ${path}`)
    for (const key of enKeys) {
      assertDeepKeyParity(
        (enVal as Record<string, unknown>)[key],
        (idVal as Record<string, unknown>)[key],
        `${path}.${key}`,
        options,
      )
    }
  }
}

describe('landing-copy key parity and Indonesian quality', () => {
  it('maintains identical keys, array lengths, and placeholders between en and id', () => {
    assertDeepKeyParity(LANDING_COPY.en, LANDING_COPY.id, 'LANDING_COPY', {
      // Natural Indonesian sample sentence for the 18s export demo has a different word count.
      allowDifferentArrayLength: ['LANDING_COPY.exportDemo.sampleWords'],
    })
  })

  it('uses natural Indonesian sample words with strictly increasing timestamps', () => {
    const words = LANDING_COPY.id.exportDemo.sampleWords
    assert.ok(words.length >= 25)
    let prevEnd = 0
    for (const word of words) {
      assert.ok(word.text.trim().length > 0)
      assert.ok(word.start >= prevEnd, `Overlapping start for "${word.text}"`)
      assert.ok(word.end > word.start, `Invalid range for "${word.text}"`)
      assert.ok(word.end <= 18.6, `Word exceeds 18.6s clip: "${word.text}"`)
      prevEnd = word.end
    }
  })

  it('keeps Indonesian FAQ items aligned with English IDs and technical facts', () => {
    const enItems = LANDING_COPY.en.faq.items
    const idItems = LANDING_COPY.id.faq.items
    assert.deepEqual(
      idItems.map((item) => item.id),
      enItems.map((item) => item.id),
    )

    const combined = idItems
      .map((item) => `${item.question} ${item.answer}`)
      .join('\n')
    for (const item of idItems) {
      assert.ok(
        item.question.endsWith('?'),
        `Expected question mark in ${item.id}`,
      )
      assert.ok(item.answer.length > 40, `Answer too short in ${item.id}`)
    }
    for (const requiredToken of [
      'SQLite',
      'PyAV',
      'AGPL-3.0-only',
      'Model Transkripsi',
      '100 bahasa',
      'CUDA',
      'CPU',
      'MP3',
      'MP4',
      'SRT',
      'CSV',
      'TXT',
    ]) {
      assert.ok(
        combined.includes(requiredToken),
        `Missing "${requiredToken}" in Indonesian FAQ`,
      )
    }
  })

  it('interpolates placeholders cleanly', () => {
    assert.equal(
      interpolate('{count} File cocok dengan “{query}”.', {
        count: 2,
        query: 'wav',
      }),
      '2 File cocok dengan “wav”.',
    )
  })
})
