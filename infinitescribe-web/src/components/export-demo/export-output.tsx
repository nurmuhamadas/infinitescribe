import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'

import {
  renderExport,
  type ExportFormat,
  type Passage,
} from '../../lib/resegment.ts'
import { DEMO_FILE_STEM, EXPORT_FORMATS } from './export-demo-data'

interface ExportOutputProps {
  passages: readonly Passage[]
  fileStem?: string
  formatAriaLabel?: string
}

export function ExportOutput({
  passages,
  fileStem = DEMO_FILE_STEM,
  formatAriaLabel = 'Export format',
}: ExportOutputProps) {
  const baseId = useId()
  const [format, setFormat] = useState<ExportFormat>('srt')
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const output = useMemo(
    () => renderExport(passages, format),
    [passages, format],
  )

  function handleTabKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const direction =
      event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (direction === 0) return
    event.preventDefault()
    const current = EXPORT_FORMATS.findIndex((item) => item.id === format)
    const next =
      (current + direction + EXPORT_FORMATS.length) % EXPORT_FORMATS.length
    setFormat(EXPORT_FORMATS[next].id)
    tabRefs.current[next]?.focus()
  }

  return (
    <div className="flex min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-background">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-3 py-2">
        <div
          role="tablist"
          aria-label={formatAriaLabel}
          onKeyDown={handleTabKeyDown}
          className="flex gap-1"
        >
          {EXPORT_FORMATS.map((item, index) => {
            const selected = item.id === format
            return (
              <button
                key={item.id}
                ref={(node) => {
                  tabRefs.current[index] = node
                }}
                id={`${baseId}-tab-${item.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`${baseId}-panel`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setFormat(item.id)}
                className={`inline-flex min-h-8 min-w-11 items-center justify-center rounded-md px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none ${
                  selected
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                {item.label}
              </button>
            )
          })}
        </div>
        <span className="truncate font-mono text-xs text-muted-foreground">
          {fileStem}.{format}
        </span>
      </div>
      <pre
        id={`${baseId}-panel`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${format}`}
        tabIndex={0}
        className="themed-scroll max-h-104 min-h-64 flex-1 overflow-auto p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none focus-visible:ring-inset"
      >
        {output}
      </pre>
    </div>
  )
}
