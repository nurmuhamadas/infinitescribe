import {
  CpuIcon,
  FileAudioIcon,
  FolderSimpleIcon,
  LockSimpleIcon,
  PlayIcon,
} from '@phosphor-icons/react'
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react'
import { useSyncExternalStore } from 'react'

interface HeroVisualFrameProps {
  sectionRef: React.RefObject<HTMLElement | null>
}

const DESKTOP_QUERY = '(min-width: 1024px)'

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

const WAVEFORM_BARS = [
  24, 38, 52, 34, 68, 84, 58, 42, 76, 92, 66, 48, 80, 62, 40, 74, 88, 54, 44,
  70, 96, 60, 36, 56, 78, 46, 32, 64, 50, 30, 42, 26,
] as const

const PREVIEW_SEGMENTS = [
  {
    id: 'seg-1',
    range: '00:00.0 – 00:04.6',
    text: 'Every recording stays on this workstation while faster-whisper decodes locally.',
    active: false,
  },
  {
    id: 'seg-2',
    range: '00:04.6 – 00:10.2',
    text: 'Click any Segment to jump straight to that timestamp and fix wording inline.',
    active: true,
  },
  {
    id: 'seg-3',
    range: '00:10.2 – 00:15.4',
    text: 'Export the finished Transcript to SRT, CSV, or TXT with custom subtitle pacing.',
    active: false,
  },
] as const

export function HeroVisualFrame({ sectionRef }: HeroVisualFrameProps) {
  const prefersReducedMotion = useReducedMotion() ?? false
  const isDesktop = useSyncExternalStore(
    subscribeDesktop,
    getDesktopSnapshot,
    getServerSnapshot,
  )
  const enableParallax = isDesktop && !prefersReducedMotion

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  })

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    mass: 0.25,
  })

  const mainFrameY = useTransform(smoothProgress, [0, 1], [0, -28])
  const upperLayerY = useTransform(smoothProgress, [0, 1], [0, -56])
  const lowerLayerY = useTransform(smoothProgress, [0, 1], [0, 26])

  return (
    <div
      data-hero-parallax="frame"
      className="relative mx-auto w-full max-w-xl lg:max-w-none"
    >
      {/* Parallax back layer: Model & hardware badge */}
      <motion.div
        style={enableParallax ? { y: upperLayerY } : undefined}
        className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card/95 px-3.5 py-2 text-xs shadow-xs backdrop-blur-xs lg:absolute lg:-top-5 lg:right-4 lg:z-20 lg:mb-0 lg:w-auto lg:gap-4"
      >
        <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
          <CpuIcon className="size-3.5 text-primary" aria-hidden="true" />
          <span className="font-mono">large-v3-turbo</span>
        </span>
        <span className="text-muted-foreground">CUDA / CPU fallback</span>
      </motion.div>

      {/* Primary Studio Paper workspace frame */}
      <motion.figure
        aria-label="MyScribe local transcription studio preview showing waveform and timestamped Segments"
        style={enableParallax ? { y: mainFrameY } : undefined}
        className="relative z-10 overflow-hidden rounded-xl border border-border bg-card shadow-[0_1px_0_0_var(--border),0_28px_56px_-34px_oklch(0.3_0.08_262/0.38)]"
      >
        {/* Window header: Project > Folder > File */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/45 px-4 py-2.5 text-xs">
          <div className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
            <FolderSimpleIcon
              className="size-3.5 shrink-0"
              aria-hidden="true"
            />
            <span className="truncate">Field Research</span>
            <span aria-hidden="true">/</span>
            <span className="inline-flex min-w-0 items-center gap-1 font-medium text-foreground">
              <FileAudioIcon
                className="size-3.5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <span className="truncate font-mono">interview-04.wav</span>
            </span>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border bg-card px-2 py-0.5 text-[11px] font-medium text-foreground">
            <LockSimpleIcon
              className="size-3 text-primary"
              aria-hidden="true"
            />
            Local only
          </span>
        </div>

        {/* Synchronized playback waveform strip */}
        <div className="border-b border-border px-4 py-4">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground"
            >
              <PlayIcon className="size-3.5" weight="fill" />
            </span>

            <div className="flex h-10 flex-1 items-end gap-0.75">
              {WAVEFORM_BARS.map((heightPct, index) => {
                const isPlayed = index < 14
                const isPlayhead = index === 14
                return (
                  <span
                    key={index}
                    aria-hidden="true"
                    style={{ height: `${heightPct}%` }}
                    className={`flex-1 rounded-xs ${
                      isPlayhead
                        ? 'bg-primary'
                        : isPlayed
                          ? 'bg-primary/65'
                          : 'bg-border'
                    }`}
                  />
                )
              })}
            </div>

            <span className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
              00:07 / 00:15
            </span>
          </div>
        </div>

        {/* Timestamped Segments */}
        <div className="divide-y divide-border">
          {PREVIEW_SEGMENTS.map((segment) => (
            <div
              key={segment.id}
              className={`px-4 py-3 text-sm transition-colors ${
                segment.active ? 'bg-primary/6' : 'bg-card'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`font-mono text-xs tabular-nums ${
                    segment.active
                      ? 'font-medium text-primary'
                      : 'text-muted-foreground'
                  }`}
                >
                  {segment.range}
                </span>
                {segment.active ? (
                  <span className="rounded-sm bg-primary/12 px-1.5 py-0.5 text-[11px] font-medium text-primary">
                    Active Segment
                  </span>
                ) : null}
              </div>
              <p className="mt-1 leading-relaxed text-foreground">
                {segment.text}
              </p>
            </div>
          ))}
        </div>
      </motion.figure>

      {/* Parallax foreground layer: SRT export snippet */}
      <motion.div
        style={enableParallax ? { y: lowerLayerY } : undefined}
        className="mt-3 rounded-lg border border-border bg-card/95 px-3.5 py-2.5 shadow-sm backdrop-blur-xs lg:absolute lg:-bottom-6 lg:-left-6 lg:z-20 lg:mt-0 lg:w-64"
      >
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-mono font-medium text-foreground">
            interview-04.srt
          </span>
          <span className="text-muted-foreground">SRT, CSV, TXT</span>
        </div>
        <pre className="mt-1.5 overflow-hidden font-mono text-[11px] leading-snug text-muted-foreground">
          {`2\n00:00:04,600 --> 00:00:10,200\nClick any Segment to seek...`}
        </pre>
      </motion.div>
    </div>
  )
}
