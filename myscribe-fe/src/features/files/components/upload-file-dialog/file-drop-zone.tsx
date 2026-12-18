import {
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react'
import { UploadSimpleIcon, WaveformIcon, XIcon } from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { formatFileSize } from '../../utils/file-format'
import {
  SUPPORTED_MEDIA_ACCEPT,
  SUPPORTED_MEDIA_EXTENSIONS,
  validateMediaFile,
} from '../../utils/file-validation'

interface FileDropZoneProps {
  selectedFile: File | null
  validationError: string | null
  disabled?: boolean
  onFileSelected: (file: File | null, error: string | null) => void
}

export function FileDropZone({
  selectedFile,
  validationError,
  disabled = false,
  onFileSelected,
}: FileDropZoneProps) {
  const inputId = useId()
  const errorId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)

  const handleCandidateFile = (candidate: File | undefined) => {
    if (candidate === undefined) {
      return
    }
    const error = validateMediaFile(candidate)
    if (error !== null) {
      onFileSelected(null, error)
      return
    }
    onFileSelected(candidate, null)
  }

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    handleCandidateFile(event.target.files?.[0])
    event.target.value = ''
  }

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    if (!disabled && !isDragging) {
      setIsDragging(true)
    }
  }

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(false)
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(false)
    if (disabled) {
      return
    }
    handleCandidateFile(event.dataTransfer.files[0])
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-sm font-medium text-foreground">
        Audio or video file
      </label>

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={SUPPORTED_MEDIA_ACCEPT}
        disabled={disabled}
        aria-describedby={validationError !== null ? errorId : undefined}
        onChange={handleInputChange}
        className="sr-only"
      />

      {selectedFile !== null ? (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/35 px-3.5 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary"
              aria-hidden="true"
            >
              <WaveformIcon className="size-4" />
            </span>
            <div className="min-w-0">
              <p
                className="truncate text-sm font-medium text-foreground"
                title={selectedFile.name}
              >
                {selectedFile.name}
              </p>
              <p className="text-xs text-muted-foreground tabular-nums">
                {formatFileSize(selectedFile.size)}
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            disabled={disabled}
            aria-label="Remove selected file"
            onClick={() => {
              onFileSelected(null, null)
            }}
          >
            <XIcon aria-hidden="true" />
          </Button>
        </div>
      ) : (
        <div
          data-testid="file-drop-zone"
          role="button"
          tabIndex={disabled ? -1 : 0}
          aria-disabled={disabled}
          onClick={() => {
            if (!disabled) {
              inputRef.current?.click()
            }
          }}
          onKeyDown={(event) => {
            if (!disabled && (event.key === 'Enter' || event.key === ' ')) {
              event.preventDefault()
              inputRef.current?.click()
            }
          }}
          onDragEnter={handleDragOver}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-7 text-center transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50',
            isDragging
              ? 'border-primary bg-primary/[0.06]'
              : validationError !== null
                ? 'border-destructive/60 bg-destructive/[0.03]'
                : 'border-border bg-muted/20 hover:border-primary/50 hover:bg-muted/35',
            disabled && 'pointer-events-none opacity-60',
          )}
        >
          <span
            className="flex size-10 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground"
            aria-hidden="true"
          >
            <UploadSimpleIcon className="size-5" />
          </span>
          <div className="flex flex-col gap-0.5">
            <p className="text-sm font-medium text-foreground">
              Drop an audio or video file here, or click to browse
            </p>
            <p className="text-xs text-muted-foreground">
              {SUPPORTED_MEDIA_EXTENSIONS.join(', ').toUpperCase()} · up to 500
              MB
            </p>
          </div>
        </div>
      )}

      {validationError !== null ? (
        <p id={errorId} className="text-xs text-destructive">
          {validationError}
        </p>
      ) : null}
    </div>
  )
}
