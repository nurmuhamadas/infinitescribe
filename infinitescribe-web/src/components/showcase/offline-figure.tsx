import {
  CpuIcon,
  GlobeIcon,
  GraphicsCardIcon,
  WifiSlashIcon,
} from '@phosphor-icons/react'
import { motion } from 'motion/react'

import { type WebLocale } from '../../lib/i18n'
import { LANDING_COPY } from '../../lib/landing-copy'
import { revealItem } from './feature-row'
import { MAX_MODEL_PARAMS, TRANSCRIPTION_MODELS } from './showcase-data'

interface OfflineFigureProps {
  locale?: WebLocale
}

export function OfflineFigure({ locale = 'en' }: OfflineFigureProps) {
  const copy = LANDING_COPY[locale].showcase.offline

  return (
    <>
      <div className="flex items-baseline justify-between gap-4 border-b border-border px-5 py-3 text-sm">
        <span className="font-medium text-foreground">
          {copy.tableHeaderModel}
        </span>
        <span className="text-muted-foreground">{copy.tableHeaderParams}</span>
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
                {copy.modelTradeoffs[model.id] ?? model.tradeoff}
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
          <p className="text-xs text-muted-foreground">
            {copy.processingUnitLabel}
          </p>
          <p className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-foreground">
            <GraphicsCardIcon
              className="size-4 text-primary"
              aria-hidden="true"
            />
            {copy.processingUnitValue}
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
            <CpuIcon className="size-3.5" aria-hidden="true" />
            {copy.processingUnitFallback}
          </p>
        </div>
        <div className="bg-muted/40 px-5 py-4">
          <p className="text-xs text-muted-foreground">{copy.languagesLabel}</p>
          <p className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-foreground">
            <GlobeIcon className="size-4 text-primary" aria-hidden="true" />
            {copy.languagesValue}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {copy.languagesDetail}
          </p>
        </div>
        <div className="bg-muted/40 px-5 py-4">
          <p className="text-xs text-muted-foreground">{copy.privacyLabel}</p>
          <p className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-foreground">
            <WifiSlashIcon className="size-4 text-primary" aria-hidden="true" />
            {copy.privacyValue}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {copy.privacyDetail}
          </p>
        </div>
      </motion.div>
    </>
  )
}
