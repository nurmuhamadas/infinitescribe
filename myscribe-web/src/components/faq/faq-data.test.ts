import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { FAQ_ITEMS } from './faq-data.ts'

describe('faq-data', () => {
  it('defines six unique, well-formed Q&A items covering all required topics', () => {
    assert.equal(FAQ_ITEMS.length, 6)

    const ids = new Set(FAQ_ITEMS.map((item) => item.id))
    assert.equal(ids.size, 6)

    for (const item of FAQ_ITEMS) {
      assert.ok(item.id.trim().length > 0)
      assert.ok(item.question.trim().endsWith('?'))
      assert.ok(item.answer.trim().length > 40)
    }

    const combined = FAQ_ITEMS.map(
      (item) => `${item.question} ${item.answer}`,
    ).join('\n')

    assert.match(combined, /offline/i)
    assert.match(combined, /local_files_only=True/)
    assert.match(combined, /MIT License/)
    assert.match(combined, /Transcription Models/)
    assert.match(combined, /English/)
    assert.match(combined, /Indonesian/)
    assert.match(combined, /CUDA/)
    assert.match(combined, /CPU/)
    assert.match(combined, /MP3/)
    assert.match(combined, /MP4/)
    assert.match(combined, /SRT/)
    assert.match(combined, /CSV/)
    assert.match(combined, /TXT/)
  })

  it('uses GLOSSARY.md terminology and avoids deprecated synonyms', () => {
    const combined = FAQ_ITEMS.map(
      (item) => `${item.question} ${item.answer}`,
    ).join('\n')

    for (const avoided of [
      /\bworkspace\b/i,
      /\bcollection\b/i,
      /\bsubfolder\b/i,
      /\bdirectory\b/i,
      /\bgroup\b/i,
      /\bitem\b/i,
      /\basset\b/i,
      /\bcaption\b/i,
      /\bsubtitle\b/i,
      /\bchunk\b/i,
      /\bcue\b/i,
      /\bengine\b/i,
      /\bpreset\b/i,
    ]) {
      assert.doesNotMatch(
        combined,
        avoided,
        `FAQ copy must not use avoided glossary term matching ${avoided}`,
      )
    }
  })
})
