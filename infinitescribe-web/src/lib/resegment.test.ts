import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { renderExport, resegmentWords, type TimedWord } from './resegment.ts'

const words = (...tuples: [string, number, number][]): TimedWord[] =>
  tuples.map(([text, start, end]) => ({ text, start, end }))

const LOOSE = {
  maxWords: 100,
  maxDuration: 100,
  maxChars: 1000,
  sentenceAware: false,
}

describe('resegmentWords', () => {
  it('starts a new passage when the next word would exceed max_words', () => {
    const passages = resegmentWords(
      words(['one', 0, 0.4], ['two', 0.5, 0.9], ['three', 1.0, 1.6]),
      { ...LOOSE, maxWords: 2 },
    )

    assert.deepEqual(passages, [
      { start: 0, end: 0.9, text: 'one two', words: 2, breakReason: 'words' },
      { start: 1.0, end: 1.6, text: 'three', words: 1, breakReason: 'end' },
    ])
  })

  it('splits after sentence-ending punctuation, including closing quotes, only when sentence_aware is on', () => {
    const input = words(
      ['She', 0, 0.3],
      ['said', 0.3, 0.6],
      ['"done."', 0.6, 1.1],
      ['Next', 1.5, 1.8],
      ['up?', 1.8, 2.2],
      ['Yes', 2.6, 2.9],
    )

    const aware = resegmentWords(input, { ...LOOSE, sentenceAware: true })
    assert.deepEqual(
      aware.map((p) => [p.text, p.breakReason]),
      [
        ['She said "done."', 'sentence'],
        ['Next up?', 'sentence'],
        ['Yes', 'end'],
      ],
    )

    const unaware = resegmentWords(input, LOOSE)
    assert.deepEqual(
      unaware.map((p) => p.text),
      ['She said "done." Next up? Yes'],
    )
  })

  it('splits when the passage would run past max_duration seconds, measured to the next word end', () => {
    const passages = resegmentWords(
      words(['a', 0, 1], ['b', 1.2, 2.0], ['c', 2.1, 3.2]),
      { ...LOOSE, maxDuration: 3 },
    )
    assert.deepEqual(
      passages.map((p) => [p.text, p.start, p.end, p.breakReason]),
      [
        ['a b', 0, 2.0, 'duration'],
        ['c', 2.1, 3.2, 'end'],
      ],
    )
  })

  it('splits when the passage would exceed max_chars, counting spaces', () => {
    // "abc de" is 6 characters; adding " f" makes 8.
    const passages = resegmentWords(
      words(['abc', 0, 1], ['de', 1, 2], ['f', 2, 3]),
      { ...LOOSE, maxChars: 7 },
    )
    assert.deepEqual(
      passages.map((p) => [p.text, p.breakReason]),
      [
        ['abc de', 'chars'],
        ['f', 'end'],
      ],
    )
  })

  it('returns no passages for an empty word stream', () => {
    assert.deepEqual(resegmentWords([], LOOSE), [])
  })
})

describe('renderExport', () => {
  // Mirrors infinitescribe-be/tests/test_export.py::test_render_srt_csv_txt_formatting
  const passages = resegmentWords(
    words(['Hello,', 0, 1], ['"world"', 1, 2], ['Two', 2, 3], ['words', 3, 4]),
    { ...LOOSE, maxWords: 2 },
  )

  it('renders 1-indexed SRT blocks with comma milliseconds', () => {
    assert.equal(
      renderExport(passages, 'srt'),
      '1\n00:00:00,000 --> 00:00:02,000\nHello, "world"\n\n' +
        '2\n00:00:02,000 --> 00:00:04,000\nTwo words\n',
    )
  })

  it('renders RFC 4180 CSV with a start,end,text header and quoted fields', () => {
    assert.equal(
      renderExport(passages, 'csv'),
      'start,end,text\r\n' +
        '00:00:00.000,00:00:02.000,"Hello, ""world"""\r\n' +
        '00:00:02.000,00:00:04.000,Two words\r\n',
    )
  })

  it('renders TXT with one passage per line', () => {
    assert.equal(renderExport(passages, 'txt'), 'Hello, "world"\nTwo words\n')
  })

  it('renders hour-long timestamps', () => {
    const late = [
      {
        start: 3725.5,
        end: 3727.25,
        text: 'Late',
        words: 1,
        breakReason: 'end' as const,
      },
    ]
    assert.equal(
      renderExport(late, 'srt'),
      '1\n01:02:05,500 --> 01:02:07,250\nLate\n',
    )
  })

  it('renders empty output for no passages', () => {
    assert.equal(renderExport([], 'srt'), '')
    assert.equal(renderExport([], 'txt'), '')
    assert.equal(renderExport([], 'csv'), 'start,end,text\r\n')
  })
})
