import {
  CheckSquareIcon,
  DownloadSimpleIcon,
  FileArchiveIcon,
  FileTextIcon,
  SquareIcon,
} from '@phosphor-icons/react'
import { useMemo, useState } from 'react'

import { type WebLocale } from '../../lib/i18n'
import { interpolate, LANDING_COPY } from '../../lib/landing-copy'
import { renderExport } from '../../lib/resegment'
import {
  DEFAULT_RESEGMENT_OPTIONS,
  getExportDownloadFilename,
  resegmentTranscript,
  type ExportFormat,
  type MockSegment,
  type ResegmentOptions,
} from './walkthrough-data'

interface StageExportProps {
  locale?: WebLocale
  segments: readonly MockSegment[]
}

const ALL_FORMATS: readonly { id: ExportFormat; label: string }[] = [
  { id: 'srt', label: 'SRT' },
  { id: 'csv', label: 'CSV' },
  { id: 'txt', label: 'TXT' },
]

const MAX_WORDS_PRESETS = [5, 8, 12] as const
const MAX_DURATION_PRESETS = [4, 10] as const
const MAX_CHARS_PRESETS = [42, 80] as const

interface OptionPillGroupProps<T extends number> {
  label: string
  options: readonly T[]
  value: T
  formatLabel?: (option: T) => string
  onChange: (next: T) => void
}

function OptionPillGroup<T extends number>({
  label,
  options,
  value,
  formatLabel,
  onChange,
}: OptionPillGroupProps<T>) {
  return (
    <div>
      <span className="block text-[11px] text-muted-foreground">{label}</span>
      <div className="mt-1 flex gap-1.5">
        {options.map((option) => {
          const active = value === option
          return (
            <button
              key={option}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(option)}
              className={`inline-flex min-h-7 min-w-8 items-center justify-center rounded-md border px-2.5 py-1 text-xs font-medium tabular-nums transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none ${
                active
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border bg-background text-muted-foreground hover:text-foreground'
              }`}
            >
              {formatLabel ? formatLabel(option) : option}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function StageExport({ locale = 'en', segments }: StageExportProps) {
  const walkthrough = LANDING_COPY[locale].walkthrough
  const copy = walkthrough.export
  const mockFile = walkthrough.mockFile
  const [selectedFormats, setSelectedFormats] = useState<ExportFormat[]>([
    'srt',
  ])
  const [previewFormat, setPreviewFormat] = useState<ExportFormat>('srt')
  const [options, setOptions] = useState<ResegmentOptions>(
    DEFAULT_RESEGMENT_OPTIONS,
  )

  const passages = useMemo(
    () => resegmentTranscript(segments, options),
    [segments, options],
  )

  const activePreviewFormat = selectedFormats.includes(previewFormat)
    ? previewFormat
    : selectedFormats[0]

  const previewText = useMemo(
    () => renderExport(passages, activePreviewFormat),
    [passages, activePreviewFormat],
  )

  const downloadFilename = getExportDownloadFilename(
    mockFile.fileStem,
    selectedFormats,
  )
  const isZipBundle = selectedFormats.length > 1
  const editedCount = segments.filter((seg) => seg.isEdited).length

  function toggleFormat(format: ExportFormat) {
    setSelectedFormats((current) => {
      if (current.includes(format)) {
        if (current.length === 1) return current
        return current.filter((item) => item !== format)
      }
      const next = [...current, format]
      setPreviewFormat(format)
      return next
    })
  }

  return (
    <div className="grid gap-3.5 md:grid-cols-[220px_1fr]">
      {/* Export formats & re-segmentation controls */}
      <div className="flex flex-col gap-3.5 rounded-lg border border-border bg-card p-3.5">
        <div>
          <span className="block text-xs font-medium text-foreground">
            {copy.formatsLabel}
          </span>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {ALL_FORMATS.map((fmt) => {
              const checked = selectedFormats.includes(fmt.id)
              return (
                <button
                  key={fmt.id}
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => toggleFormat(fmt.id)}
                  className={`inline-flex min-h-8 items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none ${
                    checked
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border bg-background text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {checked ? (
                    <CheckSquareIcon
                      className="size-3.5"
                      weight="fill"
                      aria-hidden="true"
                    />
                  ) : (
                    <SquareIcon className="size-3.5" aria-hidden="true" />
                  )}
                  {fmt.label}
                </button>
              )
            })}
          </div>
          <p className="mt-1.5 text-[11px] text-muted-foreground">
            {copy.zipHint}
          </p>
        </div>

        <div className="space-y-2.5 border-t border-border pt-3">
          <span className="block text-xs font-medium text-foreground">
            {copy.rulesLabel}
          </span>

          <OptionPillGroup
            label={copy.maxWordsLabel}
            options={MAX_WORDS_PRESETS}
            value={options.maxWords as (typeof MAX_WORDS_PRESETS)[number]}
            onChange={(maxWords) =>
              setOptions((prev) => ({ ...prev, maxWords }))
            }
          />

          <OptionPillGroup
            label={copy.maxDurationLabel}
            options={MAX_DURATION_PRESETS}
            value={options.maxDuration as (typeof MAX_DURATION_PRESETS)[number]}
            formatLabel={(secs) => `${secs}s`}
            onChange={(maxDuration) =>
              setOptions((prev) => ({ ...prev, maxDuration }))
            }
          />

          <OptionPillGroup
            label={copy.maxCharsLabel}
            options={MAX_CHARS_PRESETS}
            value={options.maxChars as (typeof MAX_CHARS_PRESETS)[number]}
            onChange={(maxChars) =>
              setOptions((prev) => ({ ...prev, maxChars }))
            }
          />

          <button
            type="button"
            role="switch"
            aria-checked={options.sentenceAware}
            onClick={() =>
              setOptions((prev) => ({
                ...prev,
                sentenceAware: !prev.sentenceAware,
              }))
            }
            className="flex min-h-9 w-full items-center justify-between rounded-md border border-border bg-background px-2.5 py-1.5 text-xs transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <span className="font-medium text-foreground">
              {copy.sentenceAwareLabel}
            </span>
            <span
              className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${
                options.sentenceAware
                  ? 'bg-primary/12 text-primary'
                  : 'bg-muted text-muted-foreground'
              }`}
            >
              {options.sentenceAware ? copy.onLabel : copy.offLabel}
            </span>
          </button>
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 rounded-md bg-primary px-2.5 py-2 text-xs font-medium text-primary-foreground">
          <span className="inline-flex min-w-0 items-center gap-1.5">
            {isZipBundle ? (
              <FileArchiveIcon className="size-4 shrink-0" aria-hidden="true" />
            ) : (
              <FileTextIcon className="size-4 shrink-0" aria-hidden="true" />
            )}
            <span className="truncate">{downloadFilename}</span>
          </span>
          <DownloadSimpleIcon className="size-4 shrink-0" aria-hidden="true" />
        </div>
      </div>

      {/* Live formatted export preview */}
      <div className="flex min-w-0 flex-col rounded-lg border border-border bg-background/70 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
          <div className="flex items-center gap-1">
            {selectedFormats.map((fmt) => {
              const active = fmt === activePreviewFormat
              return (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setPreviewFormat(fmt)}
                  className={`inline-flex min-h-7 min-w-9 items-center justify-center rounded px-2.5 py-1 text-xs font-medium uppercase transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none ${
                    active
                      ? 'bg-primary/12 text-primary'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {fmt}
                </button>
              )
            })}
          </div>
          <span className="text-[11px] text-muted-foreground tabular-nums">
            {passages.length} {copy.passagesSuffix}
            {editedCount > 0
              ? ` (${interpolate(copy.editedCountTemplate, { count: editedCount })})`
              : ''}
          </span>
        </div>

        <pre className="themed-scroll mt-2.5 max-h-60 overflow-auto rounded-md border border-border/80 bg-card p-3 font-mono text-[11px] leading-relaxed whitespace-pre-wrap text-foreground tabular-nums">
          {previewText}
        </pre>
      </div>
    </div>
  )
}
