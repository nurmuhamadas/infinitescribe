import {
  type Ref,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react'
import { PauseIcon, PlayIcon } from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'

import {
  SelectInput,
  type SelectOption,
} from '@/components/common/select-input'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { getActiveLocale, INTL_LOCALE_MAP } from '@/lib/i18n'

import { formatTimestamp } from '../../utils/file-format'

type PlaybackSpeed = '0.5' | '0.75' | '1' | '1.25' | '1.5' | '2'

const PLAYBACK_SPEEDS: readonly PlaybackSpeed[] = [
  '0.5',
  '0.75',
  '1',
  '1.25',
  '1.5',
  '2',
]

export interface FileAudioPlayerHandle {
  seekAndPlay: (timeSeconds: number) => void
}

export interface FileAudioPlayerProps {
  ref?: Ref<FileAudioPlayerHandle> | undefined
  audioUrl: string
  fileName: string
  durationSeconds: number
  onTimeChange: (currentTimeSeconds: number) => void
}

export function FileAudioPlayer({
  ref,
  audioUrl,
  fileName,
  durationSeconds,
  onTimeChange,
}: FileAudioPlayerProps) {
  const { t } = useTranslation()
  const activeLocale = getActiveLocale()
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [mediaDuration, setMediaDuration] = useState<number | null>(null)
  const [playbackSpeed, setPlaybackSpeed] = useState<PlaybackSpeed>('1')

  const playbackSpeedOptions = useMemo<SelectOption<PlaybackSpeed>[]>(() => {
    const formatter = new Intl.NumberFormat(INTL_LOCALE_MAP[activeLocale])
    return PLAYBACK_SPEEDS.map((speed) => ({
      value: speed,
      label: `${formatter.format(Number(speed))}×`,
    }))
  }, [activeLocale])

  const effectiveDuration =
    mediaDuration !== null &&
    Number.isFinite(mediaDuration) &&
    mediaDuration > 0
      ? mediaDuration
      : Math.max(0, durationSeconds)

  useEffect(() => {
    const audio = audioRef.current
    if (audio !== null) {
      audio.playbackRate = Number(playbackSpeed)
    }
  }, [playbackSpeed, audioUrl])

  const startPlayback = (audio: HTMLAudioElement) => {
    const playResult = audio.play() as Promise<void> | undefined
    setIsPlaying(true)
    if (playResult !== undefined && typeof playResult.catch === 'function') {
      void playResult.catch(() => {
        setIsPlaying(false)
      })
    }
  }

  const handleTogglePlay = () => {
    const audio = audioRef.current
    if (audio === null) {
      return
    }
    if (isPlaying) {
      audio.pause()
      setIsPlaying(false)
      return
    }
    startPlayback(audio)
  }

  const handleSeek = (nextTime: number) => {
    const clamped =
      effectiveDuration > 0
        ? Math.max(0, Math.min(effectiveDuration, nextTime))
        : Math.max(0, nextTime)
    const audio = audioRef.current
    if (audio !== null) {
      audio.currentTime = clamped
    }
    setCurrentTime(clamped)
    onTimeChange(clamped)
  }

  useImperativeHandle(ref, () => ({
    seekAndPlay: (timeSeconds: number) => {
      handleSeek(timeSeconds)
      const audio = audioRef.current
      if (audio !== null) {
        startPlayback(audio)
      }
    },
  }))

  const syncDurationFromMedia = () => {
    const audio = audioRef.current
    if (
      audio !== null &&
      Number.isFinite(audio.duration) &&
      audio.duration > 0
    ) {
      setMediaDuration(audio.duration)
    }
  }

  const handleTimeUpdate = () => {
    const audio = audioRef.current
    if (audio === null) {
      return
    }
    const nextTime = Number.isFinite(audio.currentTime) ? audio.currentTime : 0
    setCurrentTime(nextTime)
    onTimeChange(nextTime)
  }

  return (
    <aside
      aria-label={t('files.detail.playerAriaLabel', { name: fileName })}
      className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card/95 backdrop-blur-md"
    >
      <audio
        ref={audioRef}
        src={audioUrl}
        preload="metadata"
        onPlay={() => {
          setIsPlaying(true)
        }}
        onPause={() => {
          setIsPlaying(false)
        }}
        onEnded={() => {
          setIsPlaying(false)
        }}
        onLoadedMetadata={syncDurationFromMedia}
        onDurationChange={syncDurationFromMedia}
        onTimeUpdate={handleTimeUpdate}
      />

      <div className="mx-auto flex w-full max-w-5xl items-center gap-3 px-6 py-3">
        <Button
          type="button"
          size="icon"
          variant="default"
          aria-label={
            isPlaying ? t('files.detail.pause') : t('files.detail.play')
          }
          onClick={handleTogglePlay}
          className="shrink-0"
        >
          {isPlaying ? (
            <PauseIcon weight="fill" className="size-4" aria-hidden="true" />
          ) : (
            <PlayIcon weight="fill" className="size-4" aria-hidden="true" />
          )}
        </Button>

        <span
          data-testid="audio-current-time"
          className="w-12 shrink-0 text-right font-mono text-xs text-muted-foreground tabular-nums"
        >
          {formatTimestamp(currentTime)}
        </span>

        <Slider
          min={0}
          max={effectiveDuration > 0 ? effectiveDuration : 1}
          step={0.1}
          thumbAlignment="center"
          value={[
            Math.min(
              currentTime,
              effectiveDuration > 0 ? effectiveDuration : 1,
            ),
          ]}
          aria-label={t('files.detail.timelineAriaLabel')}
          aria-valuetext={t('files.detail.timelineValueText', {
            current: formatTimestamp(currentTime),
            total: formatTimestamp(effectiveDuration),
          })}
          disabled={effectiveDuration <= 0}
          onValueChange={(nextValue) => {
            const nextTime =
              typeof nextValue === 'number' ? nextValue : nextValue[0]
            if (typeof nextTime === 'number') {
              handleSeek(nextTime)
            }
          }}
          className="flex-1"
        />

        <span
          data-testid="audio-total-time"
          className="w-12 shrink-0 font-mono text-xs text-muted-foreground tabular-nums"
        >
          {formatTimestamp(effectiveDuration)}
        </span>

        <SelectInput
          ariaLabel={t('files.detail.playbackSpeedAriaLabel')}
          size="sm"
          value={playbackSpeed}
          options={playbackSpeedOptions}
          onValueChange={(nextSpeed) => {
            setPlaybackSpeed(nextSpeed)
          }}
          triggerClassName="w-20 shrink-0 font-mono text-xs"
        />
      </div>
    </aside>
  )
}
