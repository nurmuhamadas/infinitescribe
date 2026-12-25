import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { FAQ_ITEMS } from './faq-data.ts'

const COMBINED_FAQ_COPY = FAQ_ITEMS.map(
  (item) => `${item.question} ${item.answer}`,
).join('\n')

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

    assert.match(COMBINED_FAQ_COPY, /offline/i)
    assert.match(COMBINED_FAQ_COPY, /SQLite/)
    assert.match(COMBINED_FAQ_COPY, /PyAV/)
    assert.match(COMBINED_FAQ_COPY, /AGPL-3\.0-only/)
    assert.match(COMBINED_FAQ_COPY, /Transcription Models/)
    assert.match(COMBINED_FAQ_COPY, /100 languages/)
    assert.match(COMBINED_FAQ_COPY, /English/)
    assert.match(COMBINED_FAQ_COPY, /Indonesian/)
    assert.doesNotMatch(
      COMBINED_FAQ_COPY,
      /English \(en\) or Indonesian \(id\)/,
    )
    assert.doesNotMatch(COMBINED_FAQ_COPY, /Cantonese/i)
    assert.match(COMBINED_FAQ_COPY, /CUDA/)
    assert.match(COMBINED_FAQ_COPY, /CPU/)
    assert.match(COMBINED_FAQ_COPY, /MP3/)
    assert.match(COMBINED_FAQ_COPY, /MP4/)
    assert.match(COMBINED_FAQ_COPY, /SRT/)
    assert.match(COMBINED_FAQ_COPY, /CSV/)
    assert.match(COMBINED_FAQ_COPY, /TXT/)
  })

  it('uses GLOSSARY.md terminology and avoids deprecated synonyms', () => {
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
      /\bline\b/i,
      /\bcue\b/i,
      /\bengine\b/i,
      /\bpreset\b/i,
    ]) {
      assert.doesNotMatch(
        COMBINED_FAQ_COPY,
        avoided,
        `FAQ copy must not use avoided glossary term matching ${avoided}`,
      )
    }
  })
})
