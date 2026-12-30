import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react'
import { MotionConfig } from 'motion/react'
import { useId, useMemo, useState } from 'react'

import { type WebLocale } from '../../lib/i18n'
import { interpolate, LANDING_COPY } from '../../lib/landing-copy'
import {
  resegmentWords,
  type BreakReason,
  type Passage,
  type ResegmentOptions,
} from '../../lib/resegment.ts'
import {
  DEFAULT_DEMO_OPTIONS,
  NUMERIC_CONTROLS,
  type NumericControl,
} from './export-demo-data'
import { ExportOutput } from './export-output'
import { PassageList } from './passage-list'
import { PassageTimeline } from './passage-timeline'
import { SliderRow } from './slider-row'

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

interface ExportDemoProps {
  locale?: WebLocale
}

export function ExportDemo({ locale = 'en' }: ExportDemoProps) {
  const copy = LANDING_COPY[locale].exportDemo
  const switchId = useId()
  const [options, setOptions] = useState<ResegmentOptions>(DEFAULT_DEMO_OPTIONS)
  const passages = useMemo(
    () => resegmentWords(copy.sampleWords, options),
    [copy.sampleWords, options],
  )
  const breaks = countBreaks(passages)
  const isDefault =
    options.maxWords === DEFAULT_DEMO_OPTIONS.maxWords &&
    options.maxDuration === DEFAULT_DEMO_OPTIONS.maxDuration &&
    options.maxChars === DEFAULT_DEMO_OPTIONS.maxChars &&
    options.sentenceAware === DEFAULT_DEMO_OPTIONS.sentenceAware

  const localizedControls: NumericControl[] = NUMERIC_CONTROLS.map(
    (control) => ({
      ...control,
      label: copy.controls[control.key],
      unit: control.key === 'maxDuration' ? copy.controls.durationUnit : '',
    }),
  )

  const formatSplits = (count: number) =>
    count === 0
      ? copy.noSplits
      : interpolate(
          count === 1 ? copy.oneSplitTemplate : copy.manySplitsTemplate,
          { count },
        )

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="export-demo"
        aria-labelledby="export-demo-heading"
        className="border-b border-border"
      >
        <div className="mx-auto max-w-6xl px-6 py-20 sm:py-28">
          <div className="max-w-2xl">
            <h2
              id="export-demo-heading"
              className="font-heading text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl"
            >
              {copy.heading}
            </h2>
            <p className="mt-5 max-w-[60ch] text-lg leading-relaxed text-muted-foreground">
              {copy.body}
            </p>
          </div>

          <div className="mt-12 grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-8">
            <div className="flex flex-col gap-6 rounded-xl border border-border bg-card p-5 lg:self-start">
              {localizedControls.map((control) => (
                <SliderRow
                  key={control.key}
                  control={control}
                  value={options[control.key]}
                  splits={breaks[control.reason]}
                  formatSplits={formatSplits}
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
                    {copy.sentenceAwareLabel}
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
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-card focus-visible:outline-none ${
                      options.sentenceAware ? 'bg-primary' : 'bg-input'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`inline-block size-5 rounded-full bg-card shadow-sm transition-transform motion-reduce:transition-none ${
                        options.sentenceAware
                          ? 'translate-x-5.5'
                          : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
                <div className="mt-1 flex justify-between gap-3 text-xs text-muted-foreground">
                  <code className="font-mono">sentence_aware</code>
                  <span className="tabular-nums">
                    {formatSplits(breaks.sentence)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setOptions(DEFAULT_DEMO_OPTIONS)}
                disabled={isDefault}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-border text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-45"
              >
                <ArrowCounterClockwiseIcon
                  className="size-4"
                  aria-hidden="true"
                />
                {copy.resetLabel}
              </button>
            </div>

            <div className="flex min-w-0 flex-col gap-6">
              <div className="rounded-xl border border-border bg-card p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <h3 className="font-heading text-base font-semibold text-foreground">
                    {copy.timelineHeading}
                  </h3>
                  <p
                    className="text-sm text-muted-foreground tabular-nums"
                    aria-live="polite"
                  >
                    {interpolate(copy.passagesCountTemplate, {
                      passages: passages.length,
                      words: copy.sampleWords.length,
                    })}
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
                    aria-label={copy.passagesAria}
                    className="themed-scroll max-h-116 overflow-auto rounded-sm focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    <PassageList
                      passages={passages}
                      words={copy.sampleWords}
                      breakReasonLabels={copy.breakReasons}
                      timeJoiner={copy.timeJoiner}
                      charactersSuffix={copy.charactersSuffix}
                    />
                  </div>
                </div>
                <ExportOutput
                  passages={passages}
                  fileStem={copy.fileStem}
                  formatAriaLabel={copy.exportFormatAria}
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </MotionConfig>
  )
}
