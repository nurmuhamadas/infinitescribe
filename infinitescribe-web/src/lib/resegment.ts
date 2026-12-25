/**
 * Client-side mirror of the backend export re-segmentation
 * (`infinitescribe-be/infinitescribe/services/export.py`), used by landing page demos.
 */

export interface TimedWord {
  text: string
  start: number
  end: number
}

export interface ResegmentOptions {
  maxWords: number
  maxDuration: number
  maxChars: number
  sentenceAware: boolean
}

/** Which rule closed a passage; `end` marks the final passage. */
export type BreakReason = 'sentence' | 'words' | 'duration' | 'chars' | 'end'

export interface Passage {
  start: number
  end: number
  text: string
  words: number
  breakReason: BreakReason
}

const SENTENCE_END = /[.!?]["')\]\u201d\u2019]*$/

function splitReason(
  current: readonly TimedWord[],
  currentChars: number,
  next: TimedWord,
  options: ResegmentOptions,
): BreakReason | null {
  const previous = current[current.length - 1]
  if (options.sentenceAware && SENTENCE_END.test(previous.text)) {
    return 'sentence'
  }
  if (current.length + 1 > options.maxWords) return 'words'
  if (next.end - current[0].start > options.maxDuration) return 'duration'
  if (currentChars + 1 + next.text.length > options.maxChars) return 'chars'
  return null
}

export function resegmentWords(
  words: readonly TimedWord[],
  options: ResegmentOptions,
): Passage[] {
  const passages: Passage[] = []
  let current: TimedWord[] = []
  let currentChars = 0

  const close = (breakReason: BreakReason) => {
    passages.push({
      start: current[0].start,
      end: current[current.length - 1].end,
      text: current.map((word) => word.text).join(' '),
      words: current.length,
      breakReason,
    })
  }

  for (const word of words) {
    if (current.length > 0) {
      const reason = splitReason(current, currentChars, word, options)
      if (reason) {
        close(reason)
        current = []
        currentChars = 0
      }
    }
    currentChars += (current.length > 0 ? 1 : 0) + word.text.length
    current.push(word)
  }

  if (current.length > 0) close('end')
  return passages
}

export type ExportFormat = 'srt' | 'csv' | 'txt'

function formatTimestamp(seconds: number, separator: ',' | '.'): string {
  const totalMs = Math.round(Math.max(0, seconds) * 1000)
  const ms = totalMs % 1000
  const totalSeconds = Math.floor(totalMs / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const secs = totalSeconds % 60
  const pad = (value: number, width = 2) => String(value).padStart(width, '0')
  return `${pad(hours)}:${pad(minutes)}:${pad(secs)}${separator}${pad(ms, 3)}`
}

function csvField(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value
}

/** Render passages exactly as the backend export endpoint does. */
export function renderExport(
  passages: readonly Passage[],
  format: ExportFormat,
): string {
  if (format === 'csv') {
    const rows = passages.map((p) =>
      [
        formatTimestamp(p.start, '.'),
        formatTimestamp(p.end, '.'),
        csvField(p.text),
      ].join(','),
    )
    return ['start,end,text', ...rows].map((row) => `${row}\r\n`).join('')
  }

  if (passages.length === 0) return ''

  if (format === 'srt') {
    const blocks = passages.map(
      (p, index) =>
        `${index + 1}\n${formatTimestamp(p.start, ',')} --> ${formatTimestamp(p.end, ',')}\n${p.text}`,
    )
    return `${blocks.join('\n\n')}\n`
  }

  return `${passages.map((p) => p.text).join('\n')}\n`
}
