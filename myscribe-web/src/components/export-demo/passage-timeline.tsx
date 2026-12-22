import { motion } from 'motion/react'

import type { Passage } from '../../lib/resegment.ts'
import {
  REFLOW_TRANSITION,
  SAMPLE_DURATION_SECONDS,
  formatShortTime,
} from './export-demo-data'

interface PassageTimelineProps {
  passages: readonly Passage[]
}

export function PassageTimeline({ passages }: PassageTimelineProps) {
  return (
    <div aria-hidden="true">
      <div className="relative h-9 rounded-md bg-muted">
        {passages.map((passage, index) => {
          const left = (passage.start / SAMPLE_DURATION_SECONDS) * 100
          const width =
            ((passage.end - passage.start) / SAMPLE_DURATION_SECONDS) * 100
          return (
            <motion.div
              key={`${passage.start}-${passage.end}`}
              layout
              transition={REFLOW_TRANSITION}
              className={`absolute inset-y-1 flex items-center justify-center overflow-hidden rounded-sm text-[11px] font-medium tabular-nums ${
                index % 2 === 0
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-primary/55 text-primary-foreground'
              }`}
              style={{ left: `${left}%`, width: `max(2px, ${width}%)` }}
            >
              {width > 3.5 ? index + 1 : null}
            </motion.div>
          )
        })}
      </div>
      <div className="mt-1.5 flex justify-between text-xs text-muted-foreground tabular-nums">
        <span>0s</span>
        <span>{formatShortTime(SAMPLE_DURATION_SECONDS / 2)}</span>
        <span>{formatShortTime(SAMPLE_DURATION_SECONDS)}</span>
      </div>
    </div>
  )
}
