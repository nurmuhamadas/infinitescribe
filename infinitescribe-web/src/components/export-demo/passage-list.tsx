import { LayoutGroup, motion } from 'motion/react'

import type { BreakReason, Passage, TimedWord } from '../../lib/resegment.ts'
import {
  BREAK_REASON_LABELS,
  REFLOW_TRANSITION,
  SAMPLE_WORDS,
  formatShortTime,
} from './export-demo-data'

interface PassageListProps {
  passages: readonly Passage[]
  words?: readonly TimedWord[]
  breakReasonLabels?: Readonly<Record<BreakReason, string>>
  timeJoiner?: string
  charactersSuffix?: string
}

export function PassageList({
  passages,
  words = SAMPLE_WORDS,
  breakReasonLabels = BREAK_REASON_LABELS,
  timeJoiner = 'to',
  charactersSuffix = 'characters',
}: PassageListProps) {
  let wordIndex = 0
  return (
    <LayoutGroup>
      <ol className="divide-y divide-border">
        {passages.map((passage, index) => {
          const firstWord = wordIndex
          wordIndex += passage.words
          return (
            <motion.li
              key={firstWord}
              layout="position"
              transition={REFLOW_TRANSITION}
              className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 py-2.5"
            >
              <span className="pt-0.5 text-xs text-muted-foreground tabular-nums">
                {index + 1}
              </span>
              <div className="min-w-0">
                <p className="flex flex-wrap gap-x-[0.3em] text-sm leading-relaxed text-foreground">
                  {words
                    .slice(firstWord, firstWord + passage.words)
                    .map((word, offset) => (
                      <motion.span
                        key={firstWord + offset}
                        layoutId={`word-${firstWord + offset}`}
                        transition={REFLOW_TRANSITION}
                      >
                        {word.text}
                      </motion.span>
                    ))}
                </p>
                <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted-foreground tabular-nums">
                  <span>
                    {formatShortTime(passage.start)} {timeJoiner}{' '}
                    {formatShortTime(passage.end)}
                  </span>
                  <span>
                    {passage.text.length} {charactersSuffix}
                  </span>
                  <span
                    className={
                      passage.breakReason === 'end' ? '' : 'text-primary'
                    }
                  >
                    {breakReasonLabels[passage.breakReason]}
                  </span>
                </p>
              </div>
            </motion.li>
          )
        })}
      </ol>
    </LayoutGroup>
  )
}
