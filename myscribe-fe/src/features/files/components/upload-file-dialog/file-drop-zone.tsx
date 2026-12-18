import {
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react'
import {
  ArrowClockwiseIcon,
  MicrophoneIcon,
  StopIcon,
  TrashIcon,
  UploadSimpleIcon,
  WaveformIcon,
  XIcon,
} from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { formatDuration, formatFileSize } from '../../utils/file-format'
import {
  SUPPORTED_MEDIA_ACCEPT,
  SUPPORTED_MEDIA_EXTENSIONS,
} from '../../utils/file-validation'
import type { VoiceRecordingStatus } from './use-voice-recorder'

interface FileDropZoneProps {
  selectedFile: File | null
  validationError: string | null
  disabled?: boolean
  onFileChange: (file: File | null) => void
  recordingStatus: VoiceRecordingStatus
  recordingElapsedSeconds: number
  recordedPreviewUrl: string | null
  recordingError: string | null
  onStartRecording: () => void
  onStopRecording: () => void
  onDiscardRecording: () => void
  onRerecord: () => void
}

export function FileDropZone({
  selectedFile,
  validationError,
  disabled = false,
  onFileChange,
  recordingStatus,
  recordingElapsedSeconds,
  recordedPreviewUrl,
  recordingError,
  onStartRecording,
  onStopRecording,
  onDiscardRecording,
  onRerecord,
}: FileDropZoneProps) {
  const inputId = useId()
  const errorId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)

  const handleCandidateFile = (candidate: File | undefined) => {
    if (candidate === undefined) {
      return
    }
    onFileChange(candidate)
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

  const hasValidFile = selectedFile !== null && validationError === null
  const isRecordingActive =
    recordingStatus === 'recording' || recordingStatus === 'requesting'
  const isRecordedFile = hasValidFile && recordedPreviewUrl !== null

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="text-sm font-medium text-foreground"
        >
          Audio or video file
        </label>
        {!hasValidFile && !isRecordingActive ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={onStartRecording}
          >
            <MicrophoneIcon data-icon="inline-start" aria-hidden="true" />
            Record voice
          </Button>
        ) : null}
      </div>

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={SUPPORTED_MEDIA_ACCEPT}
        disabled={disabled || isRecordingActive}
        aria-invalid={validationError !== null}
        aria-describedby={validationError !== null ? errorId : undefined}
        onChange={handleInputChange}
        className="sr-only"
      />

      {isRecordingActive ? (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-lg border border-destructive/40 bg-destructive/[0.04] px-4 py-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span
                className="relative flex size-2.5 shrink-0"
                aria-hidden="true"
              >
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-destructive/75" />
                <span className="relative inline-flex size-2.5 rounded-full bg-destructive" />
              </span>
              <span className="text-sm font-medium text-foreground">
                {recordingStatus === 'requesting'
                  ? 'Requesting microphone…'
                  : 'Recording…'}
              </span>
            </div>
            <span className="font-mono text-sm font-medium text-foreground tabular-nums">
              {formatDuration(recordingElapsedSeconds)}
            </span>
          </div>

          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={disabled || recordingStatus === 'requesting'}
              onClick={onStopRecording}
            >
              <StopIcon data-icon="inline-start" aria-hidden="true" />
              Stop recording
            </Button>
          </div>
        </div>
      ) : hasValidFile ? (
        <div className="flex flex-col gap-3 rounded-lg border border-border bg-muted/35 px-3.5 py-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary"
                aria-hidden="true"
              >
                {isRecordedFile ? (
                  <MicrophoneIcon className="size-4" />
                ) : (
                  <WaveformIcon className="size-4" />
                )}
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
            {!isRecordedFile ? (
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                disabled={disabled}
                aria-label="Remove selected file"
                onClick={() => {
                  onFileChange(null)
                }}
              >
                <XIcon aria-hidden="true" />
              </Button>
            ) : null}
          </div>

          {isRecordedFile ? (
            <div className="flex flex-col gap-2.5">
              <audio
                controls
                src={recordedPreviewUrl}
                aria-label="Recorded audio preview"
                className="h-9 w-full"
              />
              <div className="flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={disabled}
                  onClick={onRerecord}
                >
                  <ArrowClockwiseIcon
                    data-icon="inline-start"
                    aria-hidden="true"
                  />
                  Re-record
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={disabled}
                  onClick={onDiscardRecording}
                >
                  <TrashIcon data-icon="inline-start" aria-hidden="true" />
                  Discard
                </Button>
              </div>
            </div>
          ) : null}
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

      {recordingError !== null ? (
        <p role="alert" className="text-xs text-destructive">
          {recordingError}
        </p>
      ) : null}
    </div>
  )
}
