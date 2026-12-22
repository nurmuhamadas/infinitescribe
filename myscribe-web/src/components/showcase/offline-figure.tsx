import { CpuIcon, GraphicsCardIcon, WifiSlashIcon } from '@phosphor-icons/react'
import { motion } from 'motion/react'

import { revealItem } from './feature-row'
import { MAX_MODEL_PARAMS, TRANSCRIPTION_MODELS } from './showcase-data'

const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'id', name: 'Indonesian' },
] as const

export function OfflineFigure() {
  return (
    <>
      <div className="flex items-baseline justify-between gap-4 border-b border-border px-5 py-3 text-sm">
        <span className="font-medium text-foreground">Transcription Model</span>
        <span className="text-muted-foreground">Parameters</span>
      </div>

      <ul className="divide-y divide-border">
        {TRANSCRIPTION_MODELS.map((model) => (
          <motion.li
            key={model.id}
            variants={revealItem}
            className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] items-center gap-4 px-5 py-2.5 sm:grid-cols-[11rem_minmax(0,1fr)]"
          >
            <div className="min-w-0">
              <span className="block truncate font-mono text-sm text-foreground">
                {model.id}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {model.tradeoff}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                <motion.div
                  className="h-full origin-left rounded-full bg-primary"
                  style={{
                    width: `${Math.max(4, (model.paramsMillions / MAX_MODEL_PARAMS) * 100)}%`,
                  }}
                  variants={{
                    hidden: { scaleX: 0 },
                    visible: {
                      scaleX: 1,
                      transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] },
                    },
                  }}
                />
              </div>
              <span className="w-12 text-right text-xs text-muted-foreground tabular-nums">
                {model.paramsMillions >= 1000
                  ? `${(model.paramsMillions / 1000).toFixed(2)} B`
                  : `${model.paramsMillions} M`}
              </span>
            </div>
          </motion.li>
        ))}
      </ul>

      <motion.div
        variants={revealItem}
        className="grid gap-px border-t border-border bg-border sm:grid-cols-3"
      >
        <div className="bg-muted/40 px-5 py-4">
          <p className="text-xs text-muted-foreground">Processing Unit</p>
          <p className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-foreground">
            <GraphicsCardIcon
              className="size-4 text-primary"
              aria-hidden="true"
            />
            CUDA GPU
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
            <CpuIcon className="size-3.5" aria-hidden="true" />
            Falls back to CPU automatically
          </p>
        </div>
        <div className="bg-muted/40 px-5 py-4">
          <p className="text-xs text-muted-foreground">Languages</p>
          <ul className="mt-1.5 space-y-1 text-sm text-foreground">
            {LANGUAGES.map((language) => (
              <li key={language.code} className="flex items-center gap-2">
                <span className="rounded-sm bg-primary/10 px-1 font-mono text-xs text-primary">
                  {language.code}
                </span>
                {language.name}
              </li>
            ))}
          </ul>
        </div>
        <div className="bg-muted/40 px-5 py-4">
          <p className="text-xs text-muted-foreground">
            Audio sent to the cloud
          </p>
          <p className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-foreground">
            <WifiSlashIcon className="size-4 text-primary" aria-hidden="true" />
            None, ever
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Models load from your local cache
          </p>
        </div>
      </motion.div>
    </>
  )
}
