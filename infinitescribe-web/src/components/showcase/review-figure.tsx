import {
  CheckIcon,
  PauseIcon,
  PencilSimpleIcon,
  PlayIcon,
} from '@phosphor-icons/react'
import { motion } from 'motion/react'
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'

import { type WebLocale } from '../../lib/i18n'
import { interpolate, LANDING_COPY } from '../../lib/landing-copy'
import { revealItem } from './feature-row'
import {
  PLAYBACK_SPEEDS,
  REVIEW_DURATION_SECONDS,
  formatClock,
  formatSpeed,
  type PlaybackSpeed,
  type ReviewSegment,
} from './showcase-data'

const TICK_MS = 100

interface ReviewFigureProps {
  locale?: WebLocale
}

export function ReviewFigure({ locale = 'en' }: ReviewFigureProps) {
  const copy = LANDING_COPY[locale].showcase.review
  const speedLabelId = useId()
  const [segments, setSegments] = useState<ReviewSegment[]>(() =>
    copy.segments.map((segment) => ({ ...segment })),
  )
  const [currentTime, setCurrentTime] = useState(copy.segments[2].start)
  const [speed, setSpeed] = useState<PlaybackSpeed>(1)
  const [isPlaying, setIsPlaying] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)

  useEffect(() => {
    if (!isPlaying) return
    const timer = window.setInterval(() => {
      setCurrentTime((time) =>
        Math.min(REVIEW_DURATION_SECONDS, time + (TICK_MS / 1000) * speed),
      )
    }, TICK_MS)
    return () => window.clearInterval(timer)
  }, [isPlaying, speed])

  const reachedEnd = currentTime >= REVIEW_DURATION_SECONDS
  useEffect(() => {
    if (reachedEnd) setIsPlaying(false)
  }, [reachedEnd])

  useEffect(() => {
    if (editingId) textareaRef.current?.focus()
  }, [editingId])

  const activeSegment = segments.find(
    (segment) =>
      currentTime >= segment.start && currentTime < segment.end + 0.3,
  )
  const progress = (currentTime / REVIEW_DURATION_SECONDS) * 100

  function togglePlayback() {
    if (!isPlaying && reachedEnd) setCurrentTime(0)
    setIsPlaying((playing) => !playing)
  }

  function seekTo(segment: ReviewSegment) {
    setCurrentTime(segment.start)
    setIsPlaying(true)
  }

  function startEditing(segment: ReviewSegment) {
    setEditingId(segment.id)
    setDraft(segment.text)
  }

  function saveEdit() {
    const trimmed = draft.trim()
    if (!editingId || !trimmed) return
    setSegments((current) =>
      current.map((segment) =>
        segment.id === editingId
          ? {
              ...segment,
              text: trimmed,
              isEdited: segment.isEdited || trimmed !== segment.text,
            }
          : segment,
      ),
    )
    setEditingId(null)
  }

  function handleEditorKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault()
      saveEdit()
    } else if (event.key === 'Escape') {
      event.preventDefault()
      setEditingId(null)
    }
  }

  return (
    <>
      <motion.div
        variants={revealItem}
        className="border-b border-border px-5 py-4"
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={togglePlayback}
            aria-label={isPlaying ? copy.pauseAria : copy.playAria}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-card focus-visible:outline-none"
          >
            {isPlaying ? (
              <PauseIcon className="size-4" weight="fill" aria-hidden="true" />
            ) : (
              <PlayIcon className="size-4" weight="fill" aria-hidden="true" />
            )}
          </button>
          <div className="relative h-1.5 flex-1 rounded-full bg-muted">
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-primary"
              style={{ width: `${progress}%` }}
            />
            {segments.map((segment) => (
              <span
                key={segment.id}
                aria-hidden="true"
                className="absolute -top-1 h-3.5 w-px bg-border"
                style={{
                  left: `${(segment.start / REVIEW_DURATION_SECONDS) * 100}%`,
                }}
              />
            ))}
          </div>
          <span className="w-24 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
            {formatClock(currentTime)} / {formatClock(REVIEW_DURATION_SECONDS)}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span id={speedLabelId} className="text-xs text-muted-foreground">
            {copy.speedLabel}
          </span>
          <div
            role="group"
            aria-labelledby={speedLabelId}
            className="inline-flex rounded-md border border-border bg-background p-0.5"
          >
            {PLAYBACK_SPEEDS.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={speed === option}
                onClick={() => setSpeed(option)}
                className={`inline-flex min-h-8 min-w-9 items-center justify-center rounded-sm px-2.5 py-1 text-xs tabular-nums transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none ${
                  speed === option
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {formatSpeed(option)}
              </button>
            ))}
          </div>
        </div>
      </motion.div>

      <ol className="divide-y divide-border">
        {segments.map((segment) => {
          const isActive = activeSegment?.id === segment.id
          const isEditing = editingId === segment.id
          return (
            <motion.li
              key={segment.id}
              variants={revealItem}
              className={`relative grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 px-5 py-3 transition-colors duration-200 ${
                isActive ? 'bg-primary/6' : ''
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 w-0.5 bg-primary"
                />
              )}
              <button
                type="button"
                onClick={() => seekTo(segment)}
                aria-label={interpolate(copy.playFromAriaTemplate, {
                  time: formatClock(segment.start),
                })}
                className={`inline-flex h-fit min-h-7 items-center rounded-sm px-1 text-xs tabular-nums underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none ${
                  isActive
                    ? 'font-medium text-primary'
                    : 'text-muted-foreground'
                }`}
              >
                {formatClock(segment.start)}
              </button>

              {isEditing ? (
                <div>
                  <label htmlFor={`${segment.id}-editor`} className="sr-only">
                    {copy.segmentTextAria}
                  </label>
                  <textarea
                    id={`${segment.id}-editor`}
                    ref={textareaRef}
                    value={draft}
                    rows={2}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={handleEditorKeyDown}
                    className="w-full resize-none rounded-md border border-input bg-background px-2.5 py-1.5 text-sm leading-relaxed text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                  />
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={saveEdit}
                      disabled={!draft.trim()}
                      className="inline-flex h-9 items-center gap-1 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-50"
                    >
                      <CheckIcon className="size-3.5" aria-hidden="true" />
                      {copy.save}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="inline-flex h-9 items-center rounded-md px-3 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                    >
                      {copy.cancel}
                    </button>
                    <span className="text-xs text-muted-foreground">
                      {copy.shortcutHint}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-3">
                  <p className="flex-1 text-sm leading-relaxed text-foreground">
                    {segment.text}
                    {segment.isEdited && (
                      <span className="ml-2 inline-block rounded-sm border border-border px-1.5 align-middle text-[11px] leading-4 text-muted-foreground">
                        {copy.editedBadge}
                      </span>
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={() => startEditing(segment)}
                    aria-label={interpolate(copy.editAriaTemplate, {
                      time: formatClock(segment.start),
                    })}
                    className="inline-flex size-9 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    <PencilSimpleIcon className="size-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </motion.li>
          )
        })}
      </ol>
    </>
  )
}
