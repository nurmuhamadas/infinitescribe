import {
  CheckIcon,
  PauseIcon,
  PencilSimpleIcon,
  PlayIcon,
  XIcon,
} from '@phosphor-icons/react'
import { useEffect, useState } from 'react'

import { type WebLocale } from '../../lib/i18n'
import { interpolate, LANDING_COPY } from '../../lib/landing-copy'
import {
  formatPlayerTime,
  formatSegmentTime,
  type MockSegment,
} from './walkthrough-data'

interface StageReviewProps {
  locale?: WebLocale
  segments: readonly MockSegment[]
  onUpdateSegment: (segmentId: string, nextText: string) => void
  onEditingChange: (isEditing: boolean) => void
}

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const

const WAVEFORM_BARS = [
  32, 48, 64, 42, 76, 88, 54, 40, 62, 74, 92, 68, 44, 36, 58, 82, 95, 70, 48,
  60, 84, 72, 50, 38, 66, 90, 78, 52, 44, 68, 86, 62, 46, 58, 72, 40,
] as const

export function StageReview({
  locale = 'en',
  segments,
  onUpdateSegment,
  onEditingChange,
}: StageReviewProps) {
  const walkthrough = LANDING_COPY[locale].walkthrough
  const copy = walkthrough.review
  const mockFile = walkthrough.mockFile
  const [currentTime, setCurrentTime] = useState(
    segments[0]?.startSeconds ?? 0.4,
  )
  const [isPlaying, setIsPlaying] = useState(false)
  const [speedIndex, setSpeedIndex] = useState(2) // 1x default
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draftText, setDraftText] = useState('')

  const playbackSpeed = SPEED_OPTIONS[speedIndex]

  useEffect(() => {
    if (!isPlaying) return
    const tickMs = 100
    const interval = window.setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + (tickMs / 1000) * playbackSpeed
        if (next >= mockFile.durationSeconds) {
          setIsPlaying(false)
          return mockFile.durationSeconds
        }
        return next
      })
    }, tickMs)

    return () => window.clearInterval(interval)
  }, [isPlaying, mockFile.durationSeconds, playbackSpeed])

  useEffect(() => {
    onEditingChange(editingId !== null)
    return () => onEditingChange(false)
  }, [editingId, onEditingChange])

  const activeSegmentId =
    segments.find(
      (seg) =>
        currentTime >= seg.startSeconds - 0.05 &&
        currentTime <= seg.endSeconds + 0.25,
    )?.id ??
    segments[0]?.id ??
    null

  function handleSeekToSegment(segment: MockSegment) {
    setCurrentTime(segment.startSeconds)
    setIsPlaying(true)
  }

  function handleStartEdit(segment: MockSegment) {
    setEditingId(segment.id)
    setDraftText(segment.text)
    setIsPlaying(false)
    setCurrentTime(segment.startSeconds)
  }

  function handleSaveEdit(segmentId: string) {
    const trimmed = draftText.trim()
    if (!trimmed) return
    onUpdateSegment(segmentId, trimmed)
    setEditingId(null)
    setDraftText('')
  }

  function handleCancelEdit() {
    setEditingId(null)
    setDraftText('')
  }

  const progressRatio = Math.min(
    1,
    Math.max(0, currentTime / mockFile.durationSeconds),
  )

  return (
    <div className="flex flex-col gap-3.5">
      {/* Synchronized audio player */}
      <div className="rounded-lg border border-border bg-card p-3.5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (currentTime >= mockFile.durationSeconds) {
                setCurrentTime(0)
              }
              setIsPlaying((playing) => !playing)
            }}
            aria-label={isPlaying ? copy.pauseAria : copy.playAria}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            {isPlaying ? (
              <PauseIcon className="size-4" weight="fill" aria-hidden="true" />
            ) : (
              <PlayIcon className="size-4" weight="fill" aria-hidden="true" />
            )}
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between text-xs">
              <span className="truncate font-medium text-foreground">
                {mockFile.fileName}
              </span>
              <span className="text-muted-foreground tabular-nums">
                {formatPlayerTime(currentTime)} /{' '}
                {formatPlayerTime(mockFile.durationSeconds)}
              </span>
            </div>

            {/* Interactive waveform scrubber */}
            <div className="relative mt-2 h-8 rounded-sm has-focus-visible:ring-2 has-focus-visible:ring-ring/50 has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-card">
              <div
                aria-hidden="true"
                className="pointer-events-none flex h-full items-end gap-0.5 py-0.5"
              >
                {WAVEFORM_BARS.map((height, index) => {
                  const barRatio = index / Math.max(1, WAVEFORM_BARS.length - 1)
                  const isPlayed = barRatio <= progressRatio
                  return (
                    <span
                      key={index}
                      style={{ height: `${height}%` }}
                      className={`block flex-1 rounded-xs transition-colors ${
                        isPlayed ? 'bg-primary' : 'bg-border'
                      }`}
                    />
                  )
                })}
              </div>
              <input
                type="range"
                min={0}
                max={mockFile.durationSeconds}
                step={0.1}
                value={Number(currentTime.toFixed(1))}
                onChange={(event) => setCurrentTime(Number(event.target.value))}
                aria-label={copy.timelineAria}
                aria-valuetext={interpolate(copy.timelineValueTemplate, {
                  current: formatPlayerTime(currentTime),
                  total: formatPlayerTime(mockFile.durationSeconds),
                })}
                data-waveform-slider="true"
                className="absolute inset-0 h-full w-full cursor-pointer touch-none appearance-none opacity-0 focus-visible:outline-none"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              setSpeedIndex((idx) => (idx + 1) % SPEED_OPTIONS.length)
            }
            aria-label={interpolate(copy.speedAriaTemplate, {
              speed: playbackSpeed,
            })}
            className="inline-flex min-h-9 min-w-11 shrink-0 items-center justify-center rounded-md border border-border bg-background px-2.5 text-xs font-medium text-foreground tabular-nums transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            {playbackSpeed}×
          </button>
        </div>
      </div>

      {/* Clickable & inline-editable Segments */}
      <div className="rounded-lg border border-border bg-background/70 p-3">
        <div className="flex items-center justify-between border-b border-border pb-2 text-xs">
          <span className="font-medium text-foreground">{copy.heading}</span>
          <span className="text-muted-foreground">{copy.subheading}</span>
        </div>

        <ul className="mt-2.5 space-y-2">
          {segments.map((segment) => {
            const isActive = segment.id === activeSegmentId
            const isEditing = editingId === segment.id

            return (
              <li
                key={segment.id}
                className={`rounded-md border px-3 py-2 text-xs transition-colors ${
                  isActive
                    ? 'border-primary/45 bg-primary/6'
                    : 'border-border/80 bg-card'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleSeekToSegment(segment)}
                    aria-label={interpolate(copy.seekAriaTemplate, {
                      time: formatSegmentTime(segment.startSeconds),
                    })}
                    className={`inline-flex min-h-7 shrink-0 items-center rounded px-1.5 py-0.5 font-medium tabular-nums transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none ${
                      isActive
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground hover:bg-primary/12 hover:text-primary'
                    }`}
                  >
                    {formatSegmentTime(segment.startSeconds)}
                  </button>

                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <div className="space-y-2">
                        <textarea
                          value={draftText}
                          onChange={(e) => setDraftText(e.target.value)}
                          onKeyDown={(e) => {
                            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                              e.preventDefault()
                              handleSaveEdit(segment.id)
                            } else if (e.key === 'Escape') {
                              e.preventDefault()
                              handleCancelEdit()
                            }
                          }}
                          rows={2}
                          aria-label={copy.editTextareaAria}
                          className="w-full resize-none rounded-md border border-input bg-background px-2.5 py-1.5 text-xs leading-relaxed text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                        />
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] text-muted-foreground">
                            {copy.shortcutHint}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={handleCancelEdit}
                              className="inline-flex min-h-8 items-center gap-1 rounded border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                            >
                              <XIcon className="size-3" aria-hidden="true" />
                              {copy.cancel}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveEdit(segment.id)}
                              disabled={!draftText.trim()}
                              className="inline-flex min-h-8 items-center gap-1 rounded bg-primary px-2.5 py-1 text-[11px] font-medium text-primary-foreground hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-50"
                            >
                              <CheckIcon
                                className="size-3"
                                aria-hidden="true"
                              />
                              {copy.save}
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleSeekToSegment(segment)}
                          className="text-left leading-relaxed text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                        >
                          {segment.text}
                        </button>
                        <div className="flex shrink-0 items-center gap-1.5">
                          {segment.isEdited && (
                            <span className="rounded bg-primary/12 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                              {copy.editedBadge}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleStartEdit(segment)}
                            aria-label={interpolate(copy.editAriaTemplate, {
                              time: formatSegmentTime(segment.startSeconds),
                            })}
                            className="inline-flex size-9 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                          >
                            <PencilSimpleIcon
                              className="size-3.5"
                              aria-hidden="true"
                            />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
