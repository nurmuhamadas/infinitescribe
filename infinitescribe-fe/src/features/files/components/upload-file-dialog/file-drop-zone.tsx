import {
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react'
import {
  MicrophoneIcon,
  UploadSimpleIcon,
  WaveformIcon,
  XIcon,
} from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { formatFileSize } from '../../utils/file-format'
import {
  SUPPORTED_MEDIA_ACCEPT,
  SUPPORTED_MEDIA_EXTENSIONS,
} from '../../utils/file-validation'
import {
  ActiveVoiceRecordingCard,
  RecordedAudioCard,
  type VoiceRecordingControls,
} from './voice-recording-panel'

interface FileDropZoneProps {
  selectedFile: File | null
  validationError: string | null
  disabled?: boolean
  onFileChange: (file: File | null) => void
  voiceRecording: VoiceRecordingControls
}

export function FileDropZone({
  selectedFile,
  validationError,
  disabled = false,
  onFileChange,
  voiceRecording,
}: FileDropZoneProps) {
  const { t } = useTranslation()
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
  const isRecordingActive = voiceRecording.status !== 'idle'
  const recordedPreviewUrl = voiceRecording.previewUrl

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="text-sm font-medium text-foreground"
        >
          {t('files.upload.fileLabel')}
        </label>
        {!hasValidFile && !isRecordingActive ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={voiceRecording.onStart}
          >
            <MicrophoneIcon data-icon="inline-start" aria-hidden="true" />
            {t('files.upload.recordVoice')}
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

      {voiceRecording.status !== 'idle' ? (
        <ActiveVoiceRecordingCard
          status={voiceRecording.status}
          elapsedSeconds={voiceRecording.elapsedSeconds}
          disabled={disabled}
          onStop={voiceRecording.onStop}
        />
      ) : hasValidFile && recordedPreviewUrl !== null ? (
        <RecordedAudioCard
          file={selectedFile}
          previewUrl={recordedPreviewUrl}
          disabled={disabled}
          onRerecord={voiceRecording.onStart}
          onDiscard={voiceRecording.onDiscard}
        />
      ) : hasValidFile ? (
        <div className="flex min-w-0 items-center justify-between gap-3 rounded-lg border border-border bg-muted/35 px-3.5 py-3">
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
            aria-label={t('files.upload.removeFileAriaLabel')}
            onClick={() => {
              onFileChange(null)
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
              ? 'border-primary bg-primary/6'
              : validationError !== null
                ? 'border-destructive/60 bg-destructive/3'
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
              {t('files.upload.dropPrompt')}
            </p>
            <p className="text-xs text-muted-foreground">
              {t('files.upload.supportedSummary', {
                formats: SUPPORTED_MEDIA_EXTENSIONS.join(', ').toUpperCase(),
              })}
            </p>
          </div>
        </div>
      )}

      {validationError !== null ? (
        <p id={errorId} className="text-xs text-destructive">
          {validationError}
        </p>
      ) : null}

      {voiceRecording.error !== null ? (
        <p role="alert" className="text-xs text-destructive">
          {t(voiceRecording.error)}
        </p>
      ) : null}
    </div>
  )
}
