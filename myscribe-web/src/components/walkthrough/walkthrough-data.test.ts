import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { renderExport } from '../../lib/resegment.ts'
import {
  DEFAULT_RESEGMENT_OPTIONS,
  INITIAL_MOCK_SEGMENTS,
  WALKTHROUGH_STAGES,
  formatPlayerTime,
  formatSegmentTime,
  getExportDownloadFilename,
  getWalkthroughStageIndex,
  resegmentTranscript,
} from './walkthrough-data.ts'

describe('walkthrough-data helpers', () => {
  it('formats player and segment timestamps cleanly', () => {
    assert.equal(formatPlayerTime(0), '00:00')
    assert.equal(formatPlayerTime(18.6), '00:18')
    assert.equal(formatSegmentTime(4.8), '00:04.8')
    assert.equal(formatSegmentTime(65.2), '01:05.2')
  })

  it('re-segments transcripts respecting maxWords and sentenceAware', () => {
    const passagesDefault = resegmentTranscript(
      INITIAL_MOCK_SEGMENTS,
      DEFAULT_RESEGMENT_OPTIONS,
    )
    assert.ok(passagesDefault.length > INITIAL_MOCK_SEGMENTS.length)
    for (const passage of passagesDefault) {
      assert.ok(passage.text.split(/\s+/).length <= 8)
      assert.ok(passage.end >= passage.start)
    }

    const passagesTight = resegmentTranscript(INITIAL_MOCK_SEGMENTS, {
      ...DEFAULT_RESEGMENT_OPTIONS,
      maxWords: 5,
    })
    assert.ok(passagesTight.length > passagesDefault.length)

    const passagesShortDuration = resegmentTranscript(INITIAL_MOCK_SEGMENTS, {
      maxWords: 50,
      maxChars: 500,
      maxDuration: 2.5,
      sentenceAware: false,
    })
    assert.ok(passagesShortDuration.length > INITIAL_MOCK_SEGMENTS.length)
  })

  it('formats SRT, CSV, and TXT outputs', () => {
    const passages = resegmentTranscript(
      [INITIAL_MOCK_SEGMENTS[0]],
      DEFAULT_RESEGMENT_OPTIONS,
    )
    const srt = renderExport(passages, 'srt')
    assert.match(
      srt,
      /^1\n\d{2}:\d{2}:\d{2},\d{3} --> \d{2}:\d{2}:\d{2},\d{3}\n/,
    )

    const csv = renderExport(passages, 'csv')
    assert.ok(csv.startsWith('start,end,text\r\n'))

    const txt = renderExport(passages, 'txt')
    assert.equal(txt.trimEnd().split('\n').length, passages.length)
  })

  it('uses direct extension for single format and .zip for multi-format bundles', () => {
    assert.equal(
      getExportDownloadFilename('interview-04', ['srt']),
      'interview-04.srt',
    )
    assert.equal(
      getExportDownloadFilename('interview-04', ['srt', 'txt']),
      'interview-04-transcript.zip',
    )
  })

  it('maps scroll progress to deliberate stage thresholds and clamps boundaries', () => {
    assert.equal(WALKTHROUGH_STAGES.length, 4)

    // Clamping at and beyond boundaries
    assert.equal(getWalkthroughStageIndex(-0.5), 0)
    assert.equal(getWalkthroughStageIndex(0), 0)
    assert.equal(getWalkthroughStageIndex(1), 3)
    assert.equal(getWalkthroughStageIndex(1.5), 3)

    // Non-finite values stay safely clamped
    assert.equal(getWalkthroughStageIndex(Number.NaN), 0)
    assert.equal(getWalkthroughStageIndex(Number.NEGATIVE_INFINITY), 0)
    assert.equal(getWalkthroughStageIndex(Number.POSITIVE_INFINITY), 3)

    // Deliberate quarter-runway thresholds for 4 stages
    assert.equal(getWalkthroughStageIndex(0.2499), 0)
    assert.equal(getWalkthroughStageIndex(0.25), 1)
    assert.equal(getWalkthroughStageIndex(0.4999), 1)
    assert.equal(getWalkthroughStageIndex(0.5), 2)
    assert.equal(getWalkthroughStageIndex(0.7499), 2)
    assert.equal(getWalkthroughStageIndex(0.75), 3)
  })
})
