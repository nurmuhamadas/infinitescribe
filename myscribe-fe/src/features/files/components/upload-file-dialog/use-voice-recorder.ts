import { useCallback, useEffect, useRef, useState } from 'react'

export type VoiceRecordingStatus = 'idle' | 'requesting' | 'recording'

const PREFERRED_MIME_TYPES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/ogg;codecs=opus',
  'audio/mp4',
] as const

const getExtensionForMimeType = (mimeType: string): string => {
  const normalized = mimeType.toLowerCase()
  if (normalized.includes('ogg')) {
    return 'ogg'
  }
  if (normalized.includes('mp4')) {
    return 'mp4'
  }
  if (normalized.includes('wav')) {
    return 'wav'
  }
  if (normalized.includes('mpeg') || normalized.includes('mp3')) {
    return 'mp3'
  }
  return 'webm'
}

const buildRecordedFileName = (date: Date, mimeType: string): string => {
  const pad = (value: number) => String(value).padStart(2, '0')
  const year = String(date.getFullYear())
  const month = pad(date.getMonth() + 1)
  const day = pad(date.getDate())
  const hours = pad(date.getHours())
  const minutes = pad(date.getMinutes())
  const extension = getExtensionForMimeType(mimeType)
  return `Recording ${year}-${month}-${day} ${hours}-${minutes}.${extension}`
}

const getPreferredMimeType = (): string | undefined => {
  if (typeof MediaRecorder.isTypeSupported !== 'function') {
    return undefined
  }
  return PREFERRED_MIME_TYPES.find((mimeType) =>
    MediaRecorder.isTypeSupported(mimeType),
  )
}

const mapRecordingError = (error: unknown): string => {
  if (error instanceof DOMException || error instanceof Error) {
    if (
      error.name === 'NotAllowedError' ||
      error.name === 'PermissionDeniedError'
    ) {
      return 'Microphone access was denied. Allow microphone permission in your browser settings, or upload an audio or video file instead.'
    }
    if (
      error.name === 'NotFoundError' ||
      error.name === 'DevicesNotFoundError'
    ) {
      return 'No microphone was found. Connect a microphone, or upload an audio or video file instead.'
    }
  }
  return 'Could not start voice recording. Please try again or upload an audio or video file instead.'
}

export interface UseVoiceRecorderOptions {
  onRecordingComplete: (file: File) => void
}

export interface VoiceRecorderState {
  status: VoiceRecordingStatus
  elapsedSeconds: number
  previewUrl: string | null
  error: string | null
  startRecording: () => Promise<void>
  stopRecording: () => void
  clearRecording: () => void
  reset: () => void
}

export function useVoiceRecorder({
  onRecordingComplete,
}: UseVoiceRecorderOptions): VoiceRecorderState {
  const [status, setStatus] = useState<VoiceRecordingStatus>('idle')
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const onCompleteRef = useRef(onRecordingComplete)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const previewUrlRef = useRef<string | null>(null)
  const cancelledRef = useRef(false)
  const requestIdRef = useRef(0)

  useEffect(() => {
    onCompleteRef.current = onRecordingComplete
  }, [onRecordingComplete])

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const stopStreamTracks = useCallback((stream: MediaStream | null) => {
    if (stream === null) {
      return
    }
    for (const track of stream.getTracks()) {
      track.stop()
    }
  }, [])

  const revokePreviewUrl = useCallback(() => {
    if (previewUrlRef.current !== null) {
      URL.revokeObjectURL(previewUrlRef.current)
      previewUrlRef.current = null
    }
    setPreviewUrl(null)
  }, [])

  const clearRecording = useCallback(() => {
    revokePreviewUrl()
    setError(null)
    setElapsedSeconds(0)
  }, [revokePreviewUrl])

  const reset = useCallback(() => {
    requestIdRef.current += 1
    cancelledRef.current = true
    clearTimer()

    const recorder = recorderRef.current
    recorderRef.current = null
    if (recorder !== null && recorder.state !== 'inactive') {
      recorder.ondataavailable = null
      recorder.onstop = null
      recorder.onerror = null
      recorder.stop()
    }

    stopStreamTracks(streamRef.current)
    streamRef.current = null
    chunksRef.current = []

    revokePreviewUrl()
    setStatus('idle')
    setElapsedSeconds(0)
    setError(null)
  }, [clearTimer, revokePreviewUrl, stopStreamTracks])

  const stopRecording = useCallback(() => {
    clearTimer()
    const recorder = recorderRef.current
    if (recorder !== null && recorder.state !== 'inactive') {
      recorder.stop()
    }
  }, [clearTimer])

  const startRecording = useCallback(async () => {
    const mediaDevices: Partial<MediaDevices> | undefined =
      typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined
    if (
      typeof mediaDevices?.getUserMedia !== 'function' ||
      typeof MediaRecorder === 'undefined'
    ) {
      setError(
        'Voice recording is not supported in this browser. You can still upload an audio or video file below.',
      )
      return
    }

    revokePreviewUrl()
    setError(null)
    setElapsedSeconds(0)
    setStatus('requesting')
    cancelledRef.current = false
    const currentRequestId = requestIdRef.current + 1
    requestIdRef.current = currentRequestId

    let stream: MediaStream
    try {
      stream = await mediaDevices.getUserMedia({ audio: true })
    } catch (caughtError: unknown) {
      if (requestIdRef.current !== currentRequestId) {
        return
      }
      setStatus('idle')
      setError(mapRecordingError(caughtError))
      return
    }

    if (requestIdRef.current !== currentRequestId) {
      stopStreamTracks(stream)
      return
    }

    try {
      const preferredMimeType = getPreferredMimeType()
      const recorder =
        preferredMimeType !== undefined
          ? new MediaRecorder(stream, { mimeType: preferredMimeType })
          : new MediaRecorder(stream)

      streamRef.current = stream
      recorderRef.current = recorder
      chunksRef.current = []

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data)
        }
      }

      recorder.onerror = () => {
        clearTimer()
        stopStreamTracks(streamRef.current)
        streamRef.current = null
        recorderRef.current = null
        chunksRef.current = []
        setStatus('idle')
        setError(
          'An error occurred while recording audio. Please try again or upload an audio or video file instead.',
        )
      }

      recorder.onstop = () => {
        clearTimer()
        stopStreamTracks(streamRef.current)
        streamRef.current = null
        recorderRef.current = null

        const chunks = chunksRef.current
        chunksRef.current = []
        setStatus('idle')

        if (cancelledRef.current) {
          return
        }

        const mimeType =
          recorder.mimeType !== ''
            ? recorder.mimeType
            : (preferredMimeType ?? 'audio/webm')
        const blob = new Blob(chunks, { type: mimeType })
        if (blob.size === 0) {
          setError('No audio was captured. Please try recording again.')
          return
        }

        const fileName = buildRecordedFileName(new Date(), mimeType)
        const recordedFile = new File([blob], fileName, {
          type: mimeType,
          lastModified: Date.now(),
        })
        const nextPreviewUrl = URL.createObjectURL(blob)
        previewUrlRef.current = nextPreviewUrl
        setPreviewUrl(nextPreviewUrl)
        onCompleteRef.current(recordedFile)
      }

      recorder.start()
      setStatus('recording')
      timerRef.current = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1)
      }, 1000)
    } catch (caughtError: unknown) {
      clearTimer()
      stopStreamTracks(stream)
      streamRef.current = null
      recorderRef.current = null
      setStatus('idle')
      setError(mapRecordingError(caughtError))
    }
  }, [clearTimer, revokePreviewUrl, stopStreamTracks])

  useEffect(() => {
    return () => {
      reset()
    }
  }, [reset])

  return {
    status,
    elapsedSeconds,
    previewUrl,
    error,
    startRecording,
    stopRecording,
    clearRecording,
    reset,
  }
}
