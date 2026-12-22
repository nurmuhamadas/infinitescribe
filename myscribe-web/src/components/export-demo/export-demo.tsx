import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react'
import { LayoutGroup, MotionConfig, motion } from 'motion/react'
import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'

import {
  renderExport,
  resegmentWords,
  type BreakReason,
  type ExportFormat,
  type Passage,
  type ResegmentOptions,
} from '../../lib/resegment.ts'
import {
  BREAK_REASON_LABELS,
  DEFAULT_DEMO_OPTIONS,
  DEMO_FILE_STEM,
  EXPORT_FORMATS,
  NUMERIC_CONTROLS,
  SAMPLE_DURATION_SECONDS,
  SAMPLE_WORDS,
  type NumericControl,
} from './export-demo-data'

const REFLOW_TRANSITION = {
  layout: { type: 'spring', stiffness: 520, damping: 42, mass: 0.6 },
} as const

function formatShortTime(seconds: number): string {
  return `${seconds.toFixed(1)}s`
}

function countBreaks(
  passages: readonly Passage[],
): Record<BreakReason, number> {
  const counts: Record<BreakReason, number> = {
    sentence: 0,
    words: 0,
    duration: 0,
    chars: 0,
    end: 0,
  }
  for (const passage of passages) counts[passage.breakReason] += 1
  return counts
}

function formatOptionValue(control: NumericControl, value: number): string {
  return `${control.step < 1 ? value.toFixed(1) : value}${control.unit}`
}

interface SliderRowProps {
  control: NumericControl
  value: number
  splits: number
  onChange: (value: number) => void
}

function SliderRow({ control, value, splits, onChange }: SliderRowProps) {
  const inputId = useId()
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label
          htmlFor={inputId}
          className="text-sm font-medium text-foreground"
        >
          {control.label}
        </label>
        <output
          htmlFor={inputId}
          className="font-heading text-base font-semibold text-foreground tabular-nums"
        >
          {formatOptionValue(control, value)}
        </output>
      </div>
      <input
        id={inputId}
        type="range"
        min={control.min}
        max={control.max}
        step={control.step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-2 w-full accent-primary"
      />
      <div className="mt-1 flex justify-between gap-3 text-xs text-muted-foreground">
        <code className="font-mono">{control.param}</code>
        <span className="tabular-nums">
          {splits === 0
            ? 'No splits'
            : `${splits} ${splits === 1 ? 'split' : 'splits'}`}
        </span>
      </div>
    </div>
  )
}

interface PassageTimelineProps {
  passages: readonly Passage[]
}

function PassageTimeline({ passages }: PassageTimelineProps) {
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

interface PassageListProps {
  passages: readonly Passage[]
}

function PassageList({ passages }: PassageListProps) {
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
                  {SAMPLE_WORDS.slice(firstWord, firstWord + passage.words).map(
                    (word, offset) => (
                      <motion.span
                        key={firstWord + offset}
                        layoutId={`word-${firstWord + offset}`}
                        transition={REFLOW_TRANSITION}
                      >
                        {word.text}
                      </motion.span>
                    ),
                  )}
                </p>
                <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted-foreground tabular-nums">
                  <span>
                    {formatShortTime(passage.start)} to{' '}
                    {formatShortTime(passage.end)}
                  </span>
                  <span>{passage.text.length} characters</span>
                  <span
                    className={
                      passage.breakReason === 'end' ? '' : 'text-primary'
                    }
                  >
                    {BREAK_REASON_LABELS[passage.breakReason]}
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

interface ExportOutputProps {
  passages: readonly Passage[]
}

function ExportOutput({ passages }: ExportOutputProps) {
  const baseId = useId()
  const [format, setFormat] = useState<ExportFormat>('srt')
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const output = useMemo(
    () => renderExport(passages, format),
    [passages, format],
  )

  function handleTabKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const direction =
      event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (direction === 0) return
    event.preventDefault()
    const current = EXPORT_FORMATS.findIndex((item) => item.id === format)
    const next =
      (current + direction + EXPORT_FORMATS.length) % EXPORT_FORMATS.length
    setFormat(EXPORT_FORMATS[next].id)
    tabRefs.current[next]?.focus()
  }

  return (
    <div className="flex min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-background">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-3 py-2">
        <div
          role="tablist"
          aria-label="Export format"
          onKeyDown={handleTabKeyDown}
          className="flex gap-1"
        >
          {EXPORT_FORMATS.map((item, index) => {
            const selected = item.id === format
            return (
              <button
                key={item.id}
                ref={(node) => {
                  tabRefs.current[index] = node
                }}
                id={`${baseId}-tab-${item.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`${baseId}-panel`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setFormat(item.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none ${
                  selected
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                {item.label}
              </button>
            )
          })}
        </div>
        <span className="truncate font-mono text-xs text-muted-foreground">
          {DEMO_FILE_STEM}.{format}
        </span>
      </div>
      <pre
        id={`${baseId}-panel`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${format}`}
        tabIndex={0}
        className="max-h-[26rem] min-h-64 flex-1 overflow-auto p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none focus-visible:ring-inset"
      >
        {output}
      </pre>
    </div>
  )
}

export function ExportDemo() {
  const switchId = useId()
  const [options, setOptions] = useState<ResegmentOptions>(DEFAULT_DEMO_OPTIONS)
  const passages = useMemo(
    () => resegmentWords(SAMPLE_WORDS, options),
    [options],
  )
  const breaks = countBreaks(passages)
  const isDefault =
    options.maxWords === DEFAULT_DEMO_OPTIONS.maxWords &&
    options.maxDuration === DEFAULT_DEMO_OPTIONS.maxDuration &&
    options.maxChars === DEFAULT_DEMO_OPTIONS.maxChars &&
    options.sentenceAware === DEFAULT_DEMO_OPTIONS.sentenceAware

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="export-demo"
        aria-labelledby="export-demo-heading"
        className="border-b border-border bg-[radial-gradient(56rem_28rem_at_0%_0%,color-mix(in_oklch,var(--primary)_9%,transparent),transparent)]"
      >
        <div className="mx-auto max-w-6xl px-6 py-20 sm:py-28">
          <div className="max-w-2xl">
            <h2
              id="export-demo-heading"
              className="font-heading text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl"
            >
              Re-segment a Transcript without transcribing it again
            </h2>
            <p className="mt-5 max-w-[60ch] text-lg leading-relaxed text-muted-foreground">
              MyScribe keeps a timestamp for every word, so export can regroup
              them into new passages on the spot. Drag the limits below. The
              output is what MyScribe would write for this 18-second clip.
            </p>
          </div>

          <div className="mt-12 grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-8">
            <div className="flex flex-col gap-6 rounded-xl border border-border bg-card p-5 lg:self-start">
              {NUMERIC_CONTROLS.map((control) => (
                <SliderRow
                  key={control.key}
                  control={control}
                  value={options[control.key]}
                  splits={breaks[control.reason]}
                  onChange={(value) =>
                    setOptions((current) => ({
                      ...current,
                      [control.key]: value,
                    }))
                  }
                />
              ))}

              <div className="border-t border-border pt-5">
                <div className="flex items-center justify-between gap-3">
                  <label
                    htmlFor={switchId}
                    className="text-sm font-medium text-foreground"
                  >
                    Split at sentence ends
                  </label>
                  <button
                    id={switchId}
                    type="button"
                    role="switch"
                    aria-checked={options.sentenceAware}
                    onClick={() =>
                      setOptions((current) => ({
                        ...current,
                        sentenceAware: !current.sentenceAware,
                      }))
                    }
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-card focus-visible:outline-none ${
                      options.sentenceAware ? 'bg-primary' : 'bg-input'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`inline-block size-4 rounded-full bg-card shadow-sm transition-transform motion-reduce:transition-none ${
                        options.sentenceAware
                          ? 'translate-x-4.5'
                          : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
                <div className="mt-1 flex justify-between gap-3 text-xs text-muted-foreground">
                  <code className="font-mono">sentence_aware</code>
                  <span className="tabular-nums">
                    {breaks.sentence === 0
                      ? 'No splits'
                      : `${breaks.sentence} ${breaks.sentence === 1 ? 'split' : 'splits'}`}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setOptions(DEFAULT_DEMO_OPTIONS)}
                disabled={isDefault}
                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-border text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-45"
              >
                <ArrowCounterClockwiseIcon
                  className="size-4"
                  aria-hidden="true"
                />
                Reset to defaults
              </button>
            </div>

            <div className="flex min-w-0 flex-col gap-6">
              <div className="rounded-xl border border-border bg-card p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <h3 className="font-heading text-base font-semibold text-foreground">
                    Passages on the timeline
                  </h3>
                  <p
                    className="text-sm text-muted-foreground tabular-nums"
                    aria-live="polite"
                  >
                    {passages.length} passages from {SAMPLE_WORDS.length} words
                  </p>
                </div>
                <div className="mt-4">
                  <PassageTimeline passages={passages} />
                </div>
              </div>

              <div className="grid min-w-0 gap-6 xl:grid-cols-2">
                <div className="min-w-0 rounded-xl border border-border bg-card px-5 py-2">
                  <div
                    tabIndex={0}
                    aria-label="Passages"
                    className="max-h-[29rem] overflow-auto rounded-sm focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    <PassageList passages={passages} />
                  </div>
                </div>
                <ExportOutput passages={passages} />
              </div>
            </div>
          </div>
        </div>
      </section>
    </MotionConfig>
  )
}
