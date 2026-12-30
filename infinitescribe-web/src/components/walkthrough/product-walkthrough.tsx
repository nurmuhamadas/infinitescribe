import { ArrowUpRightIcon, ShieldCheckIcon } from '@phosphor-icons/react'
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from 'motion/react'
import { useCallback, useRef, useState } from 'react'

import { type WebLocale } from '../../lib/i18n'
import { LANDING_COPY } from '../../lib/landing-copy'
import { StageExport } from './stage-export'
import { StageReview } from './stage-review'
import { StageTranscribe } from './stage-transcribe'
import { StageUpload } from './stage-upload'
import {
  getWalkthroughStageIndex,
  type MockSegment,
  type WalkthroughStageId,
} from './walkthrough-data'

const DESKTOP_MEDIA_QUERY = '(min-width: 1024px)'
// Matches LandingLayout's sticky h-14 (3.5rem / 56px) header so progress starts
// the moment the inner sticky panel pins below the header.
const WALKTHROUGH_SCROLL_OFFSET = ['start 56px', 'end end'] as const

function isDesktopViewport(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia(DESKTOP_MEDIA_QUERY).matches
  )
}

interface StageContentProps {
  locale: WebLocale
  stageId: WalkthroughStageId
  segments: readonly MockSegment[]
  reducedMotion: boolean
  onUpdateSegment: (segmentId: string, nextText: string) => void
  onEditingChange: (isEditing: boolean) => void
}

function StageContent({
  locale,
  stageId,
  segments,
  reducedMotion,
  onUpdateSegment,
  onEditingChange,
}: StageContentProps) {
  if (stageId === 'upload') {
    return <StageUpload locale={locale} reducedMotion={reducedMotion} />
  }
  if (stageId === 'transcribe') {
    return (
      <StageTranscribe
        locale={locale}
        segments={segments}
        reducedMotion={reducedMotion}
      />
    )
  }
  if (stageId === 'review') {
    return (
      <StageReview
        locale={locale}
        segments={segments}
        onUpdateSegment={onUpdateSegment}
        onEditingChange={onEditingChange}
      />
    )
  }
  return <StageExport locale={locale} segments={segments} />
}

interface StudioWindowChromeProps {
  projectName: string
  folderName: string
  offlineBadge: string
}

function StudioWindowChrome({
  projectName,
  folderName,
  offlineBadge,
}: StudioWindowChromeProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/45 px-4 py-2.5 text-xs">
      <div className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
        <span className="font-heading font-semibold text-foreground">
          InfiniteScribe
        </span>
        <span aria-hidden="true">/</span>
        <span className="truncate">{projectName}</span>
        <span aria-hidden="true">/</span>
        <span className="truncate font-medium text-foreground">
          {folderName}
        </span>
      </div>
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-card px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
        <ShieldCheckIcon className="size-3.5 text-primary" aria-hidden="true" />
        {offlineBadge}
      </span>
    </div>
  )
}

interface ProductWalkthroughProps {
  locale?: WebLocale
}

export function ProductWalkthrough({ locale = 'en' }: ProductWalkthroughProps) {
  const copy = LANDING_COPY[locale].walkthrough
  const prefersReducedMotion = useReducedMotion() ?? false
  const runwayRef = useRef<HTMLDivElement | null>(null)

  const [activeIndex, setActiveIndex] = useState(0)
  const [isEditingSegment, setIsEditingSegment] = useState(false)
  const [segments, setSegments] = useState<MockSegment[]>(() =>
    copy.initialSegments.map((segment) => ({ ...segment })),
  )

  const { scrollYProgress } = useScroll({
    target: runwayRef,
    offset: [...WALKTHROUGH_SCROLL_OFFSET],
  })

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    if (prefersReducedMotion || isEditingSegment || !isDesktopViewport()) {
      return
    }

    const nextIndex = getWalkthroughStageIndex(latest)
    setActiveIndex((current) => (current === nextIndex ? current : nextIndex))
  })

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

  const activeStage = copy.stages[activeIndex]

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="walkthrough"
        aria-labelledby="walkthrough-heading"
        className="relative isolate border-b border-border"
      >
        <h2 id="walkthrough-heading" className="sr-only">
          {copy.sectionHeading}
        </h2>

        {/* Desktop sticky scroll-choreographed single-stage morph */}
        {!prefersReducedMotion && (
          <div
            ref={runwayRef}
            className="mx-auto hidden max-w-6xl px-6 lg:block lg:min-h-[480vh]"
          >
            <div className="sticky top-14 flex min-h-[calc(100svh-3.5rem)] flex-col justify-center py-12">
              <div className="grid grid-cols-[minmax(0,22rem)_1fr] items-center gap-12">
                {/* Left: pinned narrative that swaps cleanly on scroll */}
                <div className="flex flex-col">
                  <div className="mb-6 flex items-center justify-between gap-4">
                    <span className="text-xs font-medium text-muted-foreground tabular-nums">
                      0{activeStage.step} / 0{copy.stages.length}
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

                {/* Right: interactive InfiniteScribe studio preview window */}
                <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
                  <StudioWindowChrome
                    projectName={copy.mockFile.projectName}
                    folderName={copy.mockFile.folderPath[1]}
                    offlineBadge={copy.windowOfflineBadge}
                  />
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
                          locale={locale}
                          stageId={activeStage.id}
                          segments={segments}
                          reducedMotion={false}
                          onUpdateSegment={handleUpdateSegment}
                          onEditingChange={setIsEditingSegment}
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
              ? 'relative mx-auto max-w-6xl px-6 py-16 sm:py-20'
              : 'relative mx-auto max-w-6xl px-6 py-16 sm:py-20 lg:hidden'
          }
        >
          <div className="space-y-16 sm:space-y-20">
            {copy.stages.map((stage) => (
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
                    0{stage.step} / 0{copy.stages.length}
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
                  <StudioWindowChrome
                    projectName={copy.mockFile.projectName}
                    folderName={copy.mockFile.folderPath[1]}
                    offlineBadge={copy.windowOfflineBadge}
                  />
                  <div className="p-4 sm:p-5">
                    <StageContent
                      locale={locale}
                      stageId={stage.id}
                      segments={segments}
                      reducedMotion={prefersReducedMotion}
                      onUpdateSegment={handleUpdateSegment}
                      onEditingChange={setIsEditingSegment}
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
