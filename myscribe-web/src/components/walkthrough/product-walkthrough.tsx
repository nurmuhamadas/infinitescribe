import {
  ArrowUpRightIcon,
  PauseIcon,
  PlayIcon,
  ShieldCheckIcon,
} from '@phosphor-icons/react'
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'

import { StageExport } from './stage-export'
import { StageReview } from './stage-review'
import { StageTranscribe } from './stage-transcribe'
import { StageUpload } from './stage-upload'
import {
  INITIAL_MOCK_SEGMENTS,
  MOCK_FILE,
  WALKTHROUGH_STAGES,
  type MockSegment,
} from './walkthrough-data'

const AUTOPLAY_INTERVAL_MS = 6000
const DESKTOP_MEDIA_QUERY = '(min-width: 1024px)'

export function ProductWalkthrough() {
  const prefersReducedMotion = useReducedMotion() ?? false
  const runwayRef = useRef<HTMLDivElement | null>(null)
  const programmaticScrollTimeoutRef = useRef<number | null>(null)
  const isProgrammaticScrollRef = useRef(false)
  const previousScrollProgressRef = useRef(0)

  const [activeIndex, setActiveIndex] = useState(0)
  const [isAutoPlaying, setIsAutoPlaying] = useState(true)
  const [isEditingSegment, setIsEditingSegment] = useState(false)
  const [segments, setSegments] = useState<MockSegment[]>(() => [
    ...INITIAL_MOCK_SEGMENTS,
  ])

  useEffect(() => {
    if (prefersReducedMotion) {
      setIsAutoPlaying(false)
    }
  }, [prefersReducedMotion])

  useEffect(() => {
    return () => {
      if (programmaticScrollTimeoutRef.current !== null) {
        window.clearTimeout(programmaticScrollTimeoutRef.current)
      }
    }
  }, [])

  const { scrollYProgress } = useScroll({
    target: runwayRef,
    offset: ['start start', 'end end'],
  })

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    const previous = previousScrollProgressRef.current
    previousScrollProgressRef.current = latest

    if (
      prefersReducedMotion ||
      isEditingSegment ||
      isProgrammaticScrollRef.current
    ) {
      return
    }
    if (
      typeof window === 'undefined' ||
      !window.matchMedia(DESKTOP_MEDIA_QUERY).matches
    ) {
      return
    }

    const insideRunway = latest > 0.001 && latest < 0.999
    const exitedFromInside = previous > 0.001 && previous < 0.999
    if (!insideRunway && !exitedFromInside) {
      return
    }

    const nextIndex = Math.min(
      WALKTHROUGH_STAGES.length - 1,
      Math.max(0, Math.floor(latest * WALKTHROUGH_STAGES.length)),
    )

    setActiveIndex((current) => {
      if (current !== nextIndex) {
        setIsAutoPlaying(false)
        return nextIndex
      }
      return current
    })
  })

  useEffect(() => {
    if (!isAutoPlaying || isEditingSegment) return
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % WALKTHROUGH_STAGES.length)
    }, AUTOPLAY_INTERVAL_MS)

    return () => window.clearInterval(timer)
  }, [isAutoPlaying, isEditingSegment])

  const handleSelectStage = useCallback(
    (index: number) => {
      setActiveIndex(index)
      setIsAutoPlaying(false)

      if (
        prefersReducedMotion ||
        typeof window === 'undefined' ||
        !runwayRef.current ||
        !window.matchMedia(DESKTOP_MEDIA_QUERY).matches
      ) {
        return
      }

      const runway = runwayRef.current
      const runwayTop = runway.getBoundingClientRect().top + window.scrollY
      const scrollableDistance = runway.offsetHeight - window.innerHeight
      if (scrollableDistance <= 0) return

      const targetProgress =
        index === 0
          ? 0.02
          : index === WALKTHROUGH_STAGES.length - 1
            ? 0.96
            : (index + 0.15) / WALKTHROUGH_STAGES.length

      isProgrammaticScrollRef.current = true
      if (programmaticScrollTimeoutRef.current !== null) {
        window.clearTimeout(programmaticScrollTimeoutRef.current)
      }

      window.scrollTo({
        top: runwayTop + scrollableDistance * targetProgress,
        behavior: 'smooth',
      })

      programmaticScrollTimeoutRef.current = window.setTimeout(() => {
        isProgrammaticScrollRef.current = false
      }, 650)
    },
    [prefersReducedMotion],
  )

  const handleUpdateSegment = useCallback(
    (segmentId: string, nextText: string) => {
      setSegments((current) =>
        current.map((seg) =>
          seg.id === segmentId
            ? { ...seg, text: nextText, isEdited: true }
            : seg,
        ),
      )
    },
    [],
  )

  const handleEditingChange = useCallback((editing: boolean) => {
    setIsEditingSegment(editing)
    if (editing) {
      setIsAutoPlaying(false)
    }
  }, [])

  const activeStage = WALKTHROUGH_STAGES[activeIndex]

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="walkthrough"
        aria-labelledby="walkthrough-heading"
        className="border-b border-border bg-background"
      >
        <div
          ref={runwayRef}
          className={
            prefersReducedMotion
              ? 'mx-auto max-w-6xl px-6 py-16 sm:py-20'
              : 'mx-auto max-w-6xl px-6 py-16 sm:py-20 lg:min-h-[260vh] lg:py-0'
          }
        >
          <div
            className={
              prefersReducedMotion
                ? ''
                : 'lg:sticky lg:top-14 lg:flex lg:min-h-[calc(100svh-3.5rem)] lg:flex-col lg:justify-center lg:py-10'
            }
          >
            {/* Header & top controls */}
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-xl">
                <h2
                  id="walkthrough-heading"
                  className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
                >
                  See the workflow from recording to export
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
                  Scroll through the four stages or jump directly to any step.
                  Every control in the preview below is interactive.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAutoPlaying((playing) => !playing)}
                  aria-pressed={isAutoPlaying}
                  className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  {isAutoPlaying ? (
                    <>
                      <PauseIcon
                        className="size-3.5 text-primary"
                        weight="fill"
                        aria-hidden="true"
                      />
                      Pause tour
                    </>
                  ) : (
                    <>
                      <PlayIcon
                        className="size-3.5 text-primary"
                        weight="fill"
                        aria-hidden="true"
                      />
                      Auto-play
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Horizontal stage tab bar (always accessible on mobile & desktop) */}
            <div
              role="tablist"
              aria-label="Product walkthrough stages"
              className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4"
            >
              {WALKTHROUGH_STAGES.map((stage, index) => {
                const isActive = index === activeIndex
                return (
                  <button
                    key={stage.id}
                    type="button"
                    role="tab"
                    id={`walkthrough-tab-${stage.id}`}
                    aria-selected={isActive}
                    aria-controls={`walkthrough-panel-${stage.id}`}
                    onClick={() => handleSelectStage(index)}
                    className={`flex items-center gap-2.5 rounded-md border px-3 py-2 text-left text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none ${
                      isActive
                        ? 'border-primary bg-primary/8 text-foreground'
                        : 'border-border bg-card text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                    }`}
                  >
                    <span
                      className={`inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums ${
                        isActive
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {stage.step}
                    </span>
                    <span className="truncate">{stage.shortLabel}</span>
                  </button>
                )
              })}
            </div>

            {/* Main split: narrative rail + interactive studio frame */}
            <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,21rem)_1fr]">
              {/* Desktop sequential narrative rail */}
              <ol className="hidden space-y-2 lg:block">
                {WALKTHROUGH_STAGES.map((stage, index) => {
                  const isActive = index === activeIndex
                  return (
                    <li
                      key={stage.id}
                      className={`rounded-lg border p-4 transition-colors ${
                        isActive
                          ? 'border-primary/45 bg-card shadow-xs'
                          : 'border-transparent bg-transparent hover:border-border hover:bg-card/60'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectStage(index)}
                        aria-expanded={isActive}
                        className="flex w-full items-center gap-2.5 text-left focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                      >
                        <span
                          className={`inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums ${
                            isActive
                              ? 'bg-primary text-primary-foreground'
                              : 'bg-muted text-muted-foreground'
                          }`}
                        >
                          {stage.step}
                        </span>
                        <span
                          className={`font-heading text-sm font-semibold ${
                            isActive
                              ? 'text-foreground'
                              : 'text-muted-foreground'
                          }`}
                        >
                          {stage.title}
                        </span>
                      </button>

                      {isActive && (
                        <div className="mt-2.5 pl-7.5">
                          <p className="text-xs leading-relaxed text-muted-foreground">
                            {stage.description}
                          </p>
                          <a
                            href={stage.docHref}
                            className="mt-2.5 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                          >
                            {stage.docLabel}
                            <ArrowUpRightIcon
                              className="size-3.5"
                              aria-hidden="true"
                            />
                          </a>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ol>

              {/* Mobile active stage summary */}
              <div className="rounded-lg border border-border bg-card p-4 lg:hidden">
                <h3 className="font-heading text-base font-semibold text-foreground">
                  {activeStage.step}. {activeStage.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {activeStage.description}
                </p>
                <a
                  href={activeStage.docHref}
                  className="mt-2.5 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  {activeStage.docLabel}
                  <ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
                </a>
              </div>

              {/* Interactive MyScribe studio preview window */}
              <div
                role="tabpanel"
                id={`walkthrough-panel-${activeStage.id}`}
                aria-labelledby={`walkthrough-tab-${activeStage.id}`}
                className="overflow-hidden rounded-xl border border-border bg-card shadow-xs"
              >
                {/* Studio window chrome */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/45 px-4 py-2.5 text-xs">
                  <div className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
                    <span className="font-heading font-semibold text-foreground">
                      MyScribe
                    </span>
                    <span aria-hidden="true">/</span>
                    <span className="truncate">{MOCK_FILE.projectName}</span>
                    <span aria-hidden="true">/</span>
                    <span className="truncate font-medium text-foreground">
                      {MOCK_FILE.folderPath[1]}
                    </span>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-card px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                    <ShieldCheckIcon
                      className="size-3.5 text-primary"
                      aria-hidden="true"
                    />
                    Offline on your machine
                  </span>
                </div>

                {/* Animated stage body */}
                <div className="min-h-88 p-4 sm:p-5">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={activeStage.id}
                      initial={
                        prefersReducedMotion ? false : { opacity: 0, y: 8 }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      exit={
                        prefersReducedMotion ? undefined : { opacity: 0, y: -6 }
                      }
                      transition={{
                        duration: prefersReducedMotion ? 0 : 0.22,
                        ease: 'easeOut',
                      }}
                    >
                      {activeStage.id === 'upload' && (
                        <StageUpload reducedMotion={prefersReducedMotion} />
                      )}
                      {activeStage.id === 'transcribe' && (
                        <StageTranscribe
                          segments={segments}
                          reducedMotion={prefersReducedMotion}
                        />
                      )}
                      {activeStage.id === 'review' && (
                        <StageReview
                          segments={segments}
                          onUpdateSegment={handleUpdateSegment}
                          onEditingChange={handleEditingChange}
                        />
                      )}
                      {activeStage.id === 'export' && (
                        <StageExport segments={segments} />
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </MotionConfig>
  )
}
