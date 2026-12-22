import {
  CheckIcon,
  CopyIcon,
  GlobeIcon,
  ScalesIcon,
} from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'

import { QUICKSTART_BADGES, QUICKSTART_STEPS } from './quickstart-data'

const INSTALLATION_HREF = '/docs/getting-started/installation/'

export function LocalQuickstart() {
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const resetTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current)
      }
    }
  }, [])

  async function handleCopy(stepId: string, command: string) {
    try {
      await navigator.clipboard.writeText(command)
      setCopiedId(stepId)
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current)
      }
      resetTimerRef.current = window.setTimeout(() => {
        setCopiedId((current) => (current === stepId ? null : current))
        resetTimerRef.current = null
      }, 2000)
    } catch {
      // Clipboard API unavailable (e.g. non-secure context); leave command selectable
    }
  }

  return (
    <section
      id="quickstart"
      aria-labelledby="quickstart-heading"
      className="border-b border-border bg-background"
    >
      <div className="mx-auto max-w-6xl px-6 py-20 sm:py-28">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <h2
              id="quickstart-heading"
              className="font-heading text-3xl font-semibold tracking-tight text-balance text-foreground sm:text-4xl"
            >
              Run Locally in Minutes
            </h2>
            <p className="mt-4 max-w-[60ch] text-lg leading-relaxed text-muted-foreground">
              Self-host PostgreSQL, the FastAPI backend, and the React web app
              on your own machine. No accounts, telemetry, or cloud uploads.
            </p>
          </div>

          <ul
            aria-label="Supported languages and license"
            className="flex flex-wrap items-center gap-2.5"
          >
            {QUICKSTART_BADGES.map((badge) => {
              const isLicense = badge.code === 'MIT'
              return (
                <li
                  key={badge.id}
                  data-quickstart-badge={badge.code}
                  title={badge.detail}
                  className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground"
                >
                  {isLicense ? (
                    <ScalesIcon
                      className="size-3.5 text-primary"
                      aria-hidden="true"
                    />
                  ) : (
                    <GlobeIcon
                      className="size-3.5 text-primary"
                      aria-hidden="true"
                    />
                  )}
                  <span>{badge.label}</span>
                  <code className="rounded-xs bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                    {badge.code}
                  </code>
                </li>
              )
            })}
          </ul>
        </div>

        <ol className="mt-12 grid gap-6 lg:grid-cols-3">
          {QUICKSTART_STEPS.map((step) => {
            const isCopied = copiedId === step.id
            return (
              <li
                key={step.id}
                data-quickstart-step={step.id}
                className="flex min-w-0 flex-col rounded-xl border border-border bg-card p-5"
              >
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-xs font-semibold text-primary tabular-nums">
                    {step.stepNumber}
                  </span>
                  <h3 className="font-heading text-base font-semibold tracking-tight text-foreground">
                    {step.title}
                  </h3>
                </div>

                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                  {step.description}
                </p>

                <div className="mt-4 flex flex-1 flex-col overflow-hidden rounded-lg border border-border bg-background">
                  <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/45 px-3 py-1.5">
                    <span className="font-mono text-[11px] text-muted-foreground">
                      bash
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        void handleCopy(step.id, step.command)
                      }}
                      aria-label={`Copy commands for step ${step.stepNumber}`}
                      className="inline-flex items-center gap-1.5 rounded-sm px-2 py-0.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                    >
                      {isCopied ? (
                        <>
                          <CheckIcon
                            className="size-3.5 text-primary"
                            aria-hidden="true"
                          />
                          <span className="text-primary">Copied</span>
                        </>
                      ) : (
                        <>
                          <CopyIcon className="size-3.5" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>

                  <pre className="flex-1 overflow-x-auto p-3.5 font-mono text-xs leading-relaxed text-foreground">
                    <code>{step.command}</code>
                  </pre>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                  {step.note}
                </p>
              </li>
            )
          })}
        </ol>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 text-sm text-muted-foreground">
          <p>
            Need <code className="font-mono text-foreground">ffmpeg</code>{' '}
            install steps, environment variables, or GPU setup details?
          </p>
          <a
            href={INSTALLATION_HREF}
            className="rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            Read the full installation guide
          </a>
        </div>

        <span className="sr-only" aria-live="polite">
          {copiedId ? 'Command copied to clipboard.' : ''}
        </span>
      </div>
    </section>
  )
}
