import { MotionConfig } from 'motion/react'
import { useRef } from 'react'

import { AcousticCanvas } from './acoustic-canvas'
import { HeroVisualFrame } from './hero-visual-frame'

const GITHUB_URL = 'https://github.com/nurmuhamadas/myscribe'
const INSTALLATION_HREF = '/docs/getting-started/installation/'

export function LandingHero() {
  const sectionRef = useRef<HTMLElement | null>(null)

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="hero"
        ref={sectionRef}
        aria-labelledby="hero-heading"
        className="relative overflow-x-clip border-b border-border bg-background"
      >
        <AcousticCanvas containerRef={sectionRef} />

        <div className="relative z-10 mx-auto max-w-6xl px-6 py-16 sm:py-22 lg:py-28">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-6">
              <h1
                id="hero-heading"
                className="font-heading text-4xl leading-[1.08] font-semibold tracking-tight text-balance text-foreground sm:text-5xl lg:text-[3.35rem]"
              >
                Unlimited offline transcription, on your own machine
              </h1>

              <p className="mt-6 max-w-[54ch] text-lg leading-relaxed text-muted-foreground">
                MyScribe is a self-hosted web app for organizing audio and video
                Files into Projects and Folders, transcribing them locally with
                faster-whisper Transcription Models, editing timestamped
                Segments, and exporting clean Transcripts to SRT, CSV, or TXT.
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-3">
                <a
                  href={INSTALLATION_HREF}
                  className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  Get Started
                </a>
                <a
                  href={GITHUB_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-card/90 px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  View on GitHub
                </a>
              </div>

              <dl className="mt-10 grid max-w-lg grid-cols-3 gap-6 border-t border-border pt-6">
                <div>
                  <dt className="text-xs text-muted-foreground">Privacy</dt>
                  <dd className="mt-0.5 font-heading text-sm font-semibold text-foreground">
                    100% local
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Languages</dt>
                  <dd className="mt-0.5 font-heading text-sm font-semibold text-foreground">
                    English &amp; Indonesian
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">License</dt>
                  <dd className="mt-0.5 font-heading text-sm font-semibold text-foreground">
                    MIT Open Source
                  </dd>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-6 lg:pl-4">
              <HeroVisualFrame sectionRef={sectionRef} />
            </div>
          </div>
        </div>
      </section>
    </MotionConfig>
  )
}
