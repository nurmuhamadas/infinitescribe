import {
  ArrowClockwiseIcon,
  MicrophoneIcon,
  StopIcon,
  TrashIcon,
} from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'

import { formatDuration, formatFileSize } from '../../utils/file-format'
import type {
  VoiceRecordingErrorKey,
  VoiceRecordingStatus,
} from './use-voice-recorder'

export interface VoiceRecordingControls {
  status: VoiceRecordingStatus
  elapsedSeconds: number
  previewUrl: string | null
  error: VoiceRecordingErrorKey | null
  onStart: () => void
  onStop: () => void
  onDiscard: () => void
}

interface ActiveVoiceRecordingCardProps {
  status: Exclude<VoiceRecordingStatus, 'idle'>
  elapsedSeconds: number
  disabled: boolean
  onStop: () => void
}

export function ActiveVoiceRecordingCard({
  status,
  elapsedSeconds,
  disabled,
  onStop,
}: ActiveVoiceRecordingCardProps) {
  const { t } = useTranslation()
  return (
    <div
      role="status"
      className="flex flex-col gap-3 rounded-lg border border-destructive/40 bg-destructive/4 px-4 py-4"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="relative flex size-2.5 shrink-0" aria-hidden="true">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-destructive/75" />
            <span className="relative inline-flex size-2.5 rounded-full bg-destructive" />
          </span>
          <span className="text-sm font-medium text-foreground">
            {status === 'requesting'
              ? t('files.recording.requesting')
              : t('files.recording.recording')}
          </span>
        </div>
        <span className="font-mono text-sm font-medium text-foreground tabular-nums">
          {formatDuration(elapsedSeconds)}
        </span>
      </div>

      <div className="flex items-center justify-end gap-2">
        <Button
          type="button"
          variant="destructive"
          size="sm"
          disabled={disabled || status === 'requesting'}
          onClick={onStop}
        >
          <StopIcon data-icon="inline-start" aria-hidden="true" />
          {t('files.recording.stop')}
        </Button>
      </div>
    </div>
  )
}

interface RecordedAudioCardProps {
  file: File
  previewUrl: string
  disabled: boolean
  onRerecord: () => void
  onDiscard: () => void
}

export function RecordedAudioCard({
  file,
  previewUrl,
  disabled,
  onRerecord,
  onDiscard,
}: RecordedAudioCardProps) {
  const { t } = useTranslation()
  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-muted/35 px-3.5 py-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <span
          className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary"
          aria-hidden="true"
        >
          <MicrophoneIcon className="size-4" />
        </span>
        <div className="min-w-0">
          <p
            className="truncate text-sm font-medium text-foreground"
            title={file.name}
          >
            {file.name}
          </p>
          <p className="text-xs text-muted-foreground tabular-nums">
            {formatFileSize(file.size)}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-2.5">
        <audio
          controls
          src={previewUrl}
          aria-label={t('files.recording.previewAriaLabel')}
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
            <ArrowClockwiseIcon data-icon="inline-start" aria-hidden="true" />
            {t('files.recording.rerecord')}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled}
            onClick={onDiscard}
          >
            <TrashIcon data-icon="inline-start" aria-hidden="true" />
            {t('files.recording.discard')}
          </Button>
        </div>
      </div>
    </div>
  )
}
