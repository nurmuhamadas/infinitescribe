import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type Variants,
} from 'motion/react'
import { useRef, useSyncExternalStore, type ReactNode } from 'react'

export interface FeatureFact {
  label: string
  value: string
}

export type SurfaceTone = 'base' | 'recessed'

interface FeatureRowProps {
  id: string
  title: string
  children: ReactNode
  facts: readonly FeatureFact[]
  docHref: string
  docLabel: string
  figure: ReactNode
  figureSide: 'left' | 'right'
  surfaceTone?: SurfaceTone
}

/** Parent variant for figures: children reveal one after another. */
export const revealGroup: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.07, delayChildren: 0.1 } },
}

export const revealItem: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] },
  },
}

const DESKTOP_QUERY = '(min-width: 1024px)'
const COPY_Y_RANGE: [number, number] = [40, -40]
const FIGURE_Y_RANGE: [number, number] = [-48, 48]

function subscribeDesktop(onChange: () => void): () => void {
  const media = window.matchMedia(DESKTOP_QUERY)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

function getDesktopSnapshot(): boolean {
  return window.matchMedia(DESKTOP_QUERY).matches
}

function getServerSnapshot(): boolean {
  return false
}

export function FeatureRow({
  id,
  title,
  children,
  facts,
  docHref,
  docLabel,
  figure,
  figureSide,
  surfaceTone = 'base',
}: FeatureRowProps) {
  const prefersReducedMotion = useReducedMotion() ?? false
  const isDesktop = useSyncExternalStore(
    subscribeDesktop,
    getDesktopSnapshot,
    getServerSnapshot,
  )
  const enableScrollMotion = isDesktop && !prefersReducedMotion

  const rowRef = useRef<HTMLElement | null>(null)
  const { scrollYProgress } = useScroll({
    target: rowRef,
    offset: ['start end', 'end start'],
  })
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 32,
    mass: 0.25,
  })

  const copyY = useTransform(smoothProgress, [0, 1], COPY_Y_RANGE)
  const figureY = useTransform(smoothProgress, [0, 1], FIGURE_Y_RANGE)

  const copyStyle = enableScrollMotion ? { y: copyY } : undefined
  const figureStyle = enableScrollMotion ? { y: figureY } : undefined

  const headingId = `${id}-heading`

  return (
    <article
      ref={rowRef}
      data-feature={id}
      data-surface-tone={surfaceTone}
      data-figure-side={figureSide}
      aria-labelledby={headingId}
      className="relative isolate grid items-center gap-10 py-10 sm:py-14 lg:min-h-[calc(100svh-3.5rem)] lg:grid-cols-12 lg:gap-14 lg:py-20"
    >
      <div
        aria-hidden="true"
        className="surface-feature-backdrop pointer-events-none absolute inset-y-0 left-1/2 -z-10 w-screen -translate-x-1/2"
      />
      <motion.div
        style={copyStyle}
        className={
          figureSide === 'left'
            ? 'lg:col-span-5 lg:col-start-8 lg:row-start-1'
            : 'lg:col-span-5'
        }
      >
        <h3
          id={headingId}
          className="font-heading text-2xl font-semibold tracking-tight text-balance text-foreground sm:text-3xl"
        >
          {title}
        </h3>
        <div className="mt-4 max-w-[58ch] space-y-3 text-base leading-relaxed text-muted-foreground">
          {children}
        </div>
        <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-border pt-5 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
          {facts.map((fact) => (
            <div key={fact.label}>
              <dt className="text-sm text-muted-foreground">{fact.label}</dt>
              <dd className="mt-0.5 font-heading text-base font-semibold text-foreground">
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>
        <a
          href={docHref}
          className="mt-6 inline-flex rounded-sm text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          {docLabel}
        </a>
      </motion.div>

      <motion.div
        style={figureStyle}
        className={
          figureSide === 'left'
            ? 'lg:col-span-7 lg:col-start-1 lg:row-start-1'
            : 'lg:col-span-7'
        }
      >
        {figure}
      </motion.div>
    </article>
  )
}

interface FigureFrameProps {
  label: string
  children: ReactNode
}

/** Shared figure shell; reveals its staggered children once on first view. */
export function FigureFrame({ label, children }: FigureFrameProps) {
  const prefersReducedMotion = useReducedMotion() ?? false
  return (
    <motion.figure
      aria-label={label}
      variants={revealGroup}
      initial={prefersReducedMotion ? false : 'hidden'}
      whileInView="visible"
      viewport={{ once: true, amount: 0.15 }}
      className="overflow-hidden rounded-xl border border-border bg-card shadow-[0_1px_0_0_var(--border),0_24px_48px_-32px_oklch(0.3_0.08_262/0.35)]"
    >
      {children}
    </motion.figure>
  )
}
