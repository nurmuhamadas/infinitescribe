import { useEffect, useId, useMemo } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  ArrowClockwiseIcon,
  LockSimpleIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react'
import { Controller, useForm, useWatch } from 'react-hook-form'

import { FormDialog } from '@/components/common/form-dialog'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { extractApiDetail, mapApiMutationError } from '@/utils/api-error'

import { useSystemCapabilities } from '../../hooks/use-system-capabilities'
import { useUploadFile } from '../../hooks/use-upload-file'
import {
  uploadFileSchema,
  type UploadFileFormValues,
  type UploadFileValidatedValues,
} from '../../schemas/upload-file'
import {
  FILE_LANGUAGE_OPTIONS,
  TRANSCRIPTION_MODELS,
  type ModelCapability,
  type TranscriptionModel,
} from '../../types/file'
import { getLanguageLabel } from '../../utils/file-format'
import { FileDropZone } from './file-drop-zone'
import { useVoiceRecorder } from './use-voice-recorder'

export interface UploadFileDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  projectId: string
  activeFolderId: string | null
  activeFolderName: string | null
  onFileUploaded?: (() => Promise<void> | void) | undefined
}

const defaultValues: UploadFileFormValues = {
  file: null,
  language: 'en',
  modelName: null,
}

const getPrerequisiteMessage = (
  ffmpegAvailable: boolean,
  hasAvailableModels: boolean,
): string | null => {
  if (!ffmpegAvailable && !hasAvailableModels) {
    return 'ffmpeg is unavailable and no local Transcription Models were found. Visit the Setup Help guide to install prerequisites before transcribing.'
  }
  if (!ffmpegAvailable) {
    return 'ffmpeg is unavailable on this host. Visit the Setup Help guide for installation instructions before transcribing.'
  }
  if (!hasAvailableModels) {
    return 'No local Transcription Models are available. Visit the Setup Help guide to download a model before transcribing.'
  }
  return null
}

export function UploadFileDialog({
  open,
  onOpenChange,
  projectId,
  activeFolderId,
  activeFolderName,
  onFileUploaded,
}: UploadFileDialogProps) {
  const languageId = useId()
  const modelId = useId()

  const {
    control,
    handleSubmit,
    reset,
    resetField,
    setValue,
    getValues,
    formState: { isValid },
  } = useForm<UploadFileFormValues, unknown, UploadFileValidatedValues>({
    resolver: zodResolver(uploadFileSchema),
    mode: 'onChange',
    defaultValues,
  })

  const {
    data: capabilities,
    isPending: isCapabilitiesPending,
    isError: isCapabilitiesError,
    isFetching: isCapabilitiesFetching,
    refetch: refetchCapabilities,
  } = useSystemCapabilities(open)

  const uploadMutation = useUploadFile(
    projectId,
    activeFolderId,
    onFileUploaded,
  )
  const { reset: resetUploadMutation } = uploadMutation

  const voiceRecorder = useVoiceRecorder({
    onRecordingComplete: (recordedFile) => {
      setValue('file', recordedFile, { shouldValidate: true })
      if (uploadMutation.isError) {
        resetUploadMutation()
      }
    },
  })
  const { reset: resetVoiceRecorder } = voiceRecorder

  const orderedModels: ModelCapability[] = useMemo(() => {
    const availabilityByModel = new Map<TranscriptionModel, boolean>(
      capabilities?.models.map((item) => [item.name, item.available]) ?? [],
    )
    return TRANSCRIPTION_MODELS.map((name) => ({
      name,
      available: availabilityByModel.get(name) ?? false,
    }))
  }, [capabilities])

  const firstAvailableModel =
    orderedModels.find((item) => item.available)?.name ?? null

  useEffect(() => {
    if (!open) {
      resetVoiceRecorder()
      reset(defaultValues)
      resetUploadMutation()
      return
    }

    if (capabilities === undefined) {
      return
    }

    const currentModel = getValues('modelName')
    const isCurrentAvailable =
      currentModel !== null &&
      orderedModels.some((item) => item.name === currentModel && item.available)

    if (!isCurrentAvailable) {
      setValue('modelName', firstAvailableModel, { shouldValidate: true })
    }
  }, [
    open,
    capabilities,
    orderedModels,
    firstAvailableModel,
    reset,
    resetUploadMutation,
    resetVoiceRecorder,
    getValues,
    setValue,
  ])

  const selectedFile = useWatch({ control, name: 'file' })

  const hasAvailableModels = firstAvailableModel !== null
  const ffmpegAvailable = capabilities?.ffmpeg_available ?? false
  const prerequisiteWarning =
    capabilities !== undefined
      ? getPrerequisiteMessage(ffmpegAvailable, hasAvailableModels)
      : null

  const isPrerequisitesBlocked =
    isCapabilitiesPending || isCapabilitiesError || prerequisiteWarning !== null
  const isRecordingActive = voiceRecorder.status !== 'idle'

  const isSubmitDisabled =
    isPrerequisitesBlocked ||
    isRecordingActive ||
    selectedFile === null ||
    !isValid

  const onSubmit = (values: UploadFileValidatedValues) => {
    if (isPrerequisitesBlocked || isRecordingActive) {
      return
    }

    uploadMutation.mutate(values, {
      onSuccess: () => {
        onOpenChange(false)
      },
    })
  }

  const handleStartRecording = () => {
    resetField('file')
    if (uploadMutation.isError) {
      resetUploadMutation()
    }
    void voiceRecorder.startRecording()
  }

  const handleDiscardRecording = () => {
    voiceRecorder.clearRecording()
    resetField('file')
    if (uploadMutation.isError) {
      resetUploadMutation()
    }
  }

  const locationDescription =
    activeFolderName !== null
      ? `Upload an audio or video recording into ${activeFolderName} to queue it for transcription.`
      : 'Upload an audio or video recording into this project to queue it for transcription.'

  const beforeForm = isCapabilitiesPending ? (
    <div role="status" className="flex flex-col gap-2">
      <span className="sr-only">Checking local transcription setup…</span>
      <Skeleton className="h-14 w-full rounded-lg" aria-hidden="true" />
    </div>
  ) : isCapabilitiesError ? (
    <Alert variant="destructive">
      <WarningCircleIcon />
      <AlertTitle>Could not check transcription setup</AlertTitle>
      <AlertDescription className="flex items-center justify-between gap-3">
        <span>
          Unable to verify local ffmpeg and Transcription Model availability.
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isCapabilitiesFetching}
          onClick={() => {
            void refetchCapabilities()
          }}
        >
          <ArrowClockwiseIcon data-icon="inline-start" aria-hidden="true" />
          Retry
        </Button>
      </AlertDescription>
    </Alert>
  ) : prerequisiteWarning !== null ? (
    <Alert className="border-amber-500/40 bg-amber-500/10 text-amber-950 dark:text-amber-100 [&>svg]:text-amber-600 dark:[&>svg]:text-amber-400">
      <WarningCircleIcon />
      <AlertTitle>Transcription setup incomplete</AlertTitle>
      <AlertDescription className="text-amber-900/90 dark:text-amber-100/90">
        {prerequisiteWarning}
      </AlertDescription>
    </Alert>
  ) : null

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Upload File"
      description={locationDescription}
      beforeForm={beforeForm}
      submitLabel="Transcribe"
      pendingLabel="Uploading…"
      isPending={uploadMutation.isPending}
      submitDisabled={isSubmitDisabled}
      errorTitle="Upload failed"
      errorMessage={
        uploadMutation.isError
          ? mapApiMutationError(
              uploadMutation.error,
              (apiError) =>
                extractApiDetail(apiError.body) ??
                'Could not upload this file. Check the file and try again.',
              { preferServerDetail: true },
            )
          : null
      }
      onSubmit={(event) => {
        void handleSubmit(onSubmit)(event)
      }}
    >
      <Controller
        control={control}
        name="file"
        render={({ field, fieldState }) => (
          <FileDropZone
            selectedFile={field.value}
            validationError={fieldState.error?.message ?? null}
            disabled={uploadMutation.isPending}
            onFileChange={(file) => {
              voiceRecorder.clearRecording()
              field.onChange(file)
              if (uploadMutation.isError) {
                resetUploadMutation()
              }
            }}
            recordingStatus={voiceRecorder.status}
            recordingElapsedSeconds={voiceRecorder.elapsedSeconds}
            recordedPreviewUrl={voiceRecorder.previewUrl}
            recordingError={voiceRecorder.error}
            onStartRecording={handleStartRecording}
            onStopRecording={voiceRecorder.stopRecording}
            onDiscardRecording={handleDiscardRecording}
            onRerecord={handleStartRecording}
          />
        )}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={languageId}>Language</Label>
          <Controller
            control={control}
            name="language"
            render={({ field }) => (
              <Select
                value={field.value}
                disabled={uploadMutation.isPending}
                onValueChange={(value) => {
                  if (value !== null) {
                    field.onChange(value)
                  }
                }}
              >
                <SelectTrigger
                  id={languageId}
                  aria-label="Language"
                  className="w-full"
                >
                  <SelectValue>{getLanguageLabel(field.value)}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {FILE_LANGUAGE_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            )}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor={modelId}>Transcription Model</Label>
          <Controller
            control={control}
            name="modelName"
            render={({ field }) => (
              <Select
                value={field.value ?? ''}
                disabled={
                  uploadMutation.isPending ||
                  isCapabilitiesPending ||
                  isCapabilitiesError
                }
                onValueChange={(value) => {
                  if (value !== null && value !== '') {
                    field.onChange(value)
                  }
                }}
              >
                <SelectTrigger
                  id={modelId}
                  aria-label="Transcription Model"
                  className="w-full"
                >
                  <SelectValue placeholder="No models available">
                    {field.value ?? 'No models available'}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {orderedModels.map((model) => (
                      <SelectItem
                        key={model.name}
                        value={model.name}
                        disabled={!model.available}
                      >
                        <span className="flex flex-1 items-center justify-between gap-2">
                          <span className="font-mono text-xs">
                            {model.name}
                          </span>
                          {!model.available ? (
                            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                              <LockSimpleIcon
                                className="size-3.5"
                                aria-hidden="true"
                              />
                              <span>Unavailable</span>
                            </span>
                          ) : null}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            )}
          />
        </div>
      </div>
    </FormDialog>
  )
}
