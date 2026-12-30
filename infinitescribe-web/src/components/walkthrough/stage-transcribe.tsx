import {
  ArrowCounterClockwiseIcon,
  CheckCircleIcon,
  CpuIcon,
  WaveformIcon,
} from '@phosphor-icons/react'
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'

import { type WebLocale } from '../../lib/i18n'
import { LANDING_COPY } from '../../lib/landing-copy'
import { formatSegmentTime, type MockSegment } from './walkthrough-data'

interface StageTranscribeProps {
  locale?: WebLocale
  segments: readonly MockSegment[]
  reducedMotion: boolean
}

export function StageTranscribe({
  locale = 'en',
  segments,
  reducedMotion,
}: StageTranscribeProps) {
  const walkthrough = LANDING_COPY[locale].walkthrough
  const copy = walkthrough.transcribe
  const mockFile = walkthrough.mockFile
  const [progress, setProgress] = useState(reducedMotion ? 100 : 12)
  const [runId, setRunId] = useState(0)

  useEffect(() => {
    if (reducedMotion) {
      setProgress(100)
      return
    }

    setProgress(12)
    const interval = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          window.clearInterval(interval)
          return 100
        }
        return Math.min(100, prev + 4)
      })
    }, 150)

    return () => window.clearInterval(interval)
  }, [reducedMotion, runId])

  const isCompleted = progress >= 100

  return (
    <div className="flex flex-col gap-3.5">
      {/* Worker status & SSE progress card */}
      <div className="rounded-lg border border-border bg-card p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-md bg-primary/10 text-primary">
              <WaveformIcon className="size-4" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">
                {mockFile.fileName}
              </p>
              <p className="text-xs text-muted-foreground">
                faster-whisper ({mockFile.model}) — {copy.localFilesSuffix}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              <CpuIcon className="size-3.5" aria-hidden="true" />
              {copy.hardwareBadge}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                isCompleted
                  ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                  : 'bg-primary/12 text-primary'
              }`}
            >
              {isCompleted ? (
                <>
                  <CheckCircleIcon
                    className="size-3.5"
                    weight="fill"
                    aria-hidden="true"
                  />
                  {copy.statusCompleted}
                </>
              ) : (
                copy.statusProcessing
              )}
            </span>
          </div>
        </div>

        {/* Progress bar */}
        <div className="mt-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">{copy.sseStreamLabel}</span>
            <div className="flex items-center gap-2">
              <span className="font-medium text-foreground tabular-nums">
                {progress}%
              </span>
              {!reducedMotion && isCompleted && (
                <button
                  type="button"
                  onClick={() => setRunId((id) => id + 1)}
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-primary hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <ArrowCounterClockwiseIcon
                    className="size-3"
                    aria-hidden="true"
                  />
                  {copy.replay}
                </button>
              )}
            </div>
          </div>
          <div
            className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={copy.progressAria}
          >
            <motion.div
              className="h-full rounded-full bg-primary"
              initial={false}
              animate={{ width: `${progress}%` }}
              transition={{
                duration: reducedMotion ? 0 : 0.16,
                ease: 'easeOut',
              }}
            />
          </div>
        </div>
      </div>

      {/* Live SSE status events & saved Segments on completion */}
      <div className="rounded-lg border border-border bg-background/70 p-3">
        <div className="flex items-center justify-between border-b border-border pb-2 text-xs">
          <span className="font-medium text-foreground">
            {isCompleted ? copy.savedSegmentsHeading : copy.liveEventsHeading}
          </span>
          <span className="text-muted-foreground tabular-nums">
            {isCompleted
              ? `${segments.length} ${copy.segmentsSavedSuffix}`
              : `${progress}${copy.percentTranscribedSuffix}`}
          </span>
        </div>

        {isCompleted ? (
          <ul className="mt-2.5 space-y-2">
            {segments.map((segment) => (
              <motion.li
                key={segment.id}
                initial={reducedMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.2 }}
                className="flex items-start gap-3 rounded-md border border-border/70 bg-card px-3 py-2 text-xs"
              >
                <span className="shrink-0 pt-0.5 font-medium text-primary tabular-nums">
                  {formatSegmentTime(segment.startSeconds)}
                </span>
                <p className="leading-relaxed text-foreground">
                  {segment.text}
                </p>
              </motion.li>
            ))}
          </ul>
        ) : (
          <ul className="mt-2.5 space-y-2">
            {copy.milestones.map((event) => {
              const reached = progress >= event.threshold
              return (
                <li
                  key={event.note}
                  className={`flex items-center justify-between gap-3 rounded-md border px-3 py-2 text-xs transition-opacity ${
                    reached
                      ? 'border-border/80 bg-card opacity-100'
                      : 'border-border/50 bg-card/50 opacity-40'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-foreground">
                      {event.status}
                    </span>
                    <span className="truncate text-foreground">
                      {event.note}
                    </span>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
                    {event.percent}%
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
