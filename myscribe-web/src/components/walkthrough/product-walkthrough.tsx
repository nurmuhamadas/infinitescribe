import { ArrowUpRightIcon, ShieldCheckIcon } from '@phosphor-icons/react'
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
  type WalkthroughStageId,
} from './walkthrough-data'

const AUTOPLAY_INTERVAL_MS = 6000
const DESKTOP_MEDIA_QUERY = '(min-width: 1024px)'

function isDesktopViewport(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia(DESKTOP_MEDIA_QUERY).matches
  )
}

interface StageContentProps {
  stageId: WalkthroughStageId
  segments: readonly MockSegment[]
  reducedMotion: boolean
  onUpdateSegment: (segmentId: string, nextText: string) => void
  onEditingChange: (isEditing: boolean) => void
}

function StageContent({
  stageId,
  segments,
  reducedMotion,
  onUpdateSegment,
  onEditingChange,
}: StageContentProps) {
  if (stageId === 'upload') {
    return <StageUpload reducedMotion={reducedMotion} />
  }
  if (stageId === 'transcribe') {
    return <StageTranscribe segments={segments} reducedMotion={reducedMotion} />
  }
  if (stageId === 'review') {
    return (
      <StageReview
        segments={segments}
        onUpdateSegment={onUpdateSegment}
        onEditingChange={onEditingChange}
      />
    )
  }
  return <StageExport segments={segments} />
}

function StudioWindowChrome() {
  return (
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
        <ShieldCheckIcon className="size-3.5 text-primary" aria-hidden="true" />
        Offline on your machine
      </span>
    </div>
  )
}

export function ProductWalkthrough() {
  const prefersReducedMotion = useReducedMotion() ?? false
  const runwayRef = useRef<HTMLDivElement | null>(null)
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

  const { scrollYProgress } = useScroll({
    target: runwayRef,
    offset: ['start start', 'end end'],
  })

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    const previous = previousScrollProgressRef.current
    previousScrollProgressRef.current = latest

    if (prefersReducedMotion || isEditingSegment || !isDesktopViewport()) {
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

    setIsAutoPlaying(false)
    setActiveIndex(nextIndex)
  })

  useEffect(() => {
    if (!isAutoPlaying || isEditingSegment || prefersReducedMotion) return
    const timer = window.setInterval(() => {
      if (!isDesktopViewport()) return
      setActiveIndex((current) => (current + 1) % WALKTHROUGH_STAGES.length)
    }, AUTOPLAY_INTERVAL_MS)

    return () => window.clearInterval(timer)
  }, [isAutoPlaying, isEditingSegment, prefersReducedMotion])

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
        <h2 id="walkthrough-heading" className="sr-only">
          Product walkthrough
        </h2>

        {/* Desktop sticky scroll-choreographed single-stage morph */}
        {!prefersReducedMotion && (
          <div
            ref={runwayRef}
            className="mx-auto hidden max-w-6xl px-6 lg:block lg:min-h-[320vh]"
          >
            <div className="sticky top-14 flex min-h-[calc(100svh-3.5rem)] flex-col justify-center py-12">
              <div className="grid grid-cols-[minmax(0,22rem)_1fr] items-center gap-12">
                {/* Left: pinned narrative that swaps cleanly on scroll */}
                <div className="flex flex-col">
                  <div className="mb-6 flex items-center justify-between gap-4">
                    <span className="text-xs font-medium text-muted-foreground tabular-nums">
                      0{activeStage.step} / 0{WALKTHROUGH_STAGES.length}
                    </span>
                  </div>

                  <div className="min-h-56">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div
                        key={activeStage.id}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.24, ease: 'easeOut' }}
                      >
                        <h3 className="font-heading text-3xl font-semibold tracking-tight text-balance text-foreground">
                          {activeStage.title}
                        </h3>
                        <p className="mt-4 max-w-md text-base leading-relaxed text-muted-foreground">
                          {activeStage.description}
                        </p>
                        <a
                          href={activeStage.docHref}
                          className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                        >
                          {activeStage.docLabel}
                          <ArrowUpRightIcon
                            className="size-4"
                            aria-hidden="true"
                          />
                        </a>
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>

                {/* Right: interactive MyScribe studio preview window */}
                <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
                  <StudioWindowChrome />
                  <div className="min-h-88 p-5">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div
                        key={activeStage.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.24, ease: 'easeOut' }}
                      >
                        <StageContent
                          stageId={activeStage.id}
                          segments={segments}
                          reducedMotion={false}
                          onUpdateSegment={handleUpdateSegment}
                          onEditingChange={handleEditingChange}
                        />
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Mobile (and prefers-reduced-motion): regular vertical scroll with each stage appearing on scroll */}
        <div
          className={
            prefersReducedMotion
              ? 'mx-auto max-w-6xl px-6 py-16 sm:py-20'
              : 'mx-auto max-w-6xl px-6 py-16 sm:py-20 lg:hidden'
          }
        >
          <div className="space-y-16 sm:space-y-20">
            {WALKTHROUGH_STAGES.map((stage) => (
              <motion.article
                key={stage.id}
                data-walkthrough-stage={stage.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.35,
                  ease: 'easeOut',
                }}
                className="grid items-center gap-6 lg:grid-cols-[minmax(0,22rem)_1fr] lg:gap-12"
              >
                <div>
                  <span className="text-xs font-medium text-muted-foreground tabular-nums">
                    0{stage.step} / 0{WALKTHROUGH_STAGES.length}
                  </span>
                  <h3 className="mt-3 font-heading text-2xl font-semibold tracking-tight text-balance text-foreground sm:text-3xl">
                    {stage.title}
                  </h3>
                  <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
                    {stage.description}
                  </p>
                  <a
                    href={stage.docHref}
                    className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    {stage.docLabel}
                    <ArrowUpRightIcon className="size-4" aria-hidden="true" />
                  </a>
                </div>

                <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
                  <StudioWindowChrome />
                  <div className="p-4 sm:p-5">
                    <StageContent
                      stageId={stage.id}
                      segments={segments}
                      reducedMotion={prefersReducedMotion}
                      onUpdateSegment={handleUpdateSegment}
                      onEditingChange={handleEditingChange}
                    />
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>
    </MotionConfig>
  )
}
