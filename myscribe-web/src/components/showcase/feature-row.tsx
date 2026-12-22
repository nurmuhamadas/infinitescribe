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

interface FeatureRowProps {
  id: string
  title: string
  children: ReactNode
  facts: readonly FeatureFact[]
  docHref: string
  docLabel: string
  figure: ReactNode
  figureSide: 'left' | 'right'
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
const LEFT_Y_RANGE: [number, number] = [-32, 32]
const RIGHT_Y_RANGE: [number, number] = [44, -44]
const HORIZONTAL_KEYFRAMES = [0, 0.42, 0.62, 1]
const LEFT_X_RANGE = [-24, 0, 0, -10]
const RIGHT_X_RANGE = [24, 0, 0, 10]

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

  const leftY = useTransform(smoothProgress, [0, 1], LEFT_Y_RANGE)
  const rightY = useTransform(smoothProgress, [0, 1], RIGHT_Y_RANGE)
  const leftX = useTransform(smoothProgress, HORIZONTAL_KEYFRAMES, LEFT_X_RANGE)
  const rightX = useTransform(
    smoothProgress,
    HORIZONTAL_KEYFRAMES,
    RIGHT_X_RANGE,
  )

  const copyStyle = enableScrollMotion
    ? figureSide === 'left'
      ? { x: rightX, y: rightY }
      : { x: leftX, y: leftY }
    : undefined
  const figureStyle = enableScrollMotion
    ? figureSide === 'left'
      ? { x: leftX, y: leftY }
      : { x: rightX, y: rightY }
    : undefined

  const headingId = `${id}-heading`

  return (
    <article
      ref={rowRef}
      data-feature={id}
      aria-labelledby={headingId}
      className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14"
    >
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
