import {
  CheckSquareIcon,
  DownloadSimpleIcon,
  FileArchiveIcon,
  FileTextIcon,
  SquareIcon,
} from '@phosphor-icons/react'
import { useMemo, useState } from 'react'

import {
  DEFAULT_RESEGMENT_OPTIONS,
  MOCK_FILE,
  formatExportPreview,
  getExportDownloadFilename,
  resegmentTranscript,
  type ExportFormat,
  type MockSegment,
  type ResegmentOptions,
} from './walkthrough-data'

interface StageExportProps {
  segments: readonly MockSegment[]
}

const ALL_FORMATS: readonly { id: ExportFormat; label: string }[] = [
  { id: 'srt', label: 'SRT' },
  { id: 'csv', label: 'CSV' },
  { id: 'txt', label: 'TXT' },
]

const MAX_WORDS_PRESETS = [5, 8, 12] as const
const MAX_CHARS_PRESETS = [42, 80] as const

export function StageExport({ segments }: StageExportProps) {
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
    () => formatExportPreview(passages, activePreviewFormat),
    [passages, activePreviewFormat],
  )

  const downloadFilename = getExportDownloadFilename(
    MOCK_FILE.fileStem,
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
            Export formats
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
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none ${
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
            Select multiple formats to bundle as a .zip archive.
          </p>
        </div>

        <div className="space-y-2.5 border-t border-border pt-3">
          <span className="block text-xs font-medium text-foreground">
            Re-segmentation rules
          </span>

          <div>
            <span className="block text-[11px] text-muted-foreground">
              Max words per passage
            </span>
            <div className="mt-1 flex gap-1.5">
              {MAX_WORDS_PRESETS.map((value) => {
                const active = options.maxWords === value
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setOptions((prev) => ({ ...prev, maxWords: value }))
                    }
                    className={`rounded-md border px-2 py-0.5 text-xs font-medium tabular-nums transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none ${
                      active
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border bg-background text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {value}
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <span className="block text-[11px] text-muted-foreground">
              Max characters
            </span>
            <div className="mt-1 flex gap-1.5">
              {MAX_CHARS_PRESETS.map((value) => {
                const active = options.maxChars === value
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setOptions((prev) => ({ ...prev, maxChars: value }))
                    }
                    className={`rounded-md border px-2 py-0.5 text-xs font-medium tabular-nums transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none ${
                      active
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border bg-background text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {value}
                  </button>
                )
              })}
            </div>
          </div>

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
            className="flex w-full items-center justify-between rounded-md border border-border bg-background px-2.5 py-1.5 text-xs transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <span className="font-medium text-foreground">Sentence-aware</span>
            <span
              className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${
                options.sentenceAware
                  ? 'bg-primary/12 text-primary'
                  : 'bg-muted text-muted-foreground'
              }`}
            >
              {options.sentenceAware ? 'On' : 'Off'}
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
                  className={`rounded px-2 py-0.5 text-xs font-medium uppercase transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none ${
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
            {passages.length} passages
            {editedCount > 0 ? ` (${editedCount} edited)` : ''}
          </span>
        </div>

        <pre className="mt-2.5 max-h-60 overflow-auto rounded-md border border-border/80 bg-card p-3 font-mono text-[11px] leading-relaxed whitespace-pre-wrap text-foreground tabular-nums">
          {previewText}
        </pre>
      </div>
    </div>
  )
}
