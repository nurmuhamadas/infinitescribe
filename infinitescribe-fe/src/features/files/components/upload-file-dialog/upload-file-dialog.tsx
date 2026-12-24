import { useEffect, useId, useMemo, useRef, type ReactNode } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowClockwiseIcon, LockSimpleIcon } from '@phosphor-icons/react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { Link } from 'react-router'

import { FormDialog } from '@/components/common/form-dialog'
import { InlineAlert } from '@/components/common/inline-alert'
import {
  SelectInput,
  type SelectOption,
} from '@/components/common/select-input'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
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
  TRANSCRIPTION_MODELS,
  type ModelCapability,
  type TranscriptionModel,
} from '../../types/file'
import {
  readTranscriptionDefaults,
  type TranscriptionDefaults,
} from '../../utils/transcription-defaults'
import { LanguageCombobox } from '../language-combobox'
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

const buildInitialFormValues = (
  defaults: TranscriptionDefaults,
): UploadFileFormValues => ({
  file: null,
  language: defaults.defaultLanguage,
  modelName: null,
})

const getPrerequisiteDescription = (
  ffmpegAvailable: boolean,
  hasAvailableModels: boolean,
  onSettingsClick: () => void,
): ReactNode => {
  const settingsLink = (
    <Link to="/settings" className="font-medium" onClick={onSettingsClick}>
      Settings
    </Link>
  )

  if (!ffmpegAvailable && !hasAvailableModels) {
    return (
      <>
        ffmpeg is unavailable and no local Transcription Models were found. Open{' '}
        {settingsLink} to install prerequisites before transcribing.
      </>
    )
  }
  if (!ffmpegAvailable) {
    return (
      <>
        ffmpeg is unavailable on this host. Open {settingsLink} for installation
        instructions before transcribing.
      </>
    )
  }
  if (!hasAvailableModels) {
    return (
      <>
        No local Transcription Models are available. Open {settingsLink} to
        download a model before transcribing.
      </>
    )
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
  const languageErrorId = useId()
  const modelId = useId()
  const wasOpenRef = useRef(false)
  const hasAppliedDefaultModelRef = useRef(false)

  const {
    control,
    handleSubmit,
    reset,
    resetField,
    setValue,
    getValues,
    trigger,
    formState: { isValid },
  } = useForm<UploadFileFormValues, unknown, UploadFileValidatedValues>({
    resolver: zodResolver(uploadFileSchema),
    mode: 'onChange',
    defaultValues: buildInitialFormValues(readTranscriptionDefaults()),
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

  const clearUploadError = () => {
    if (uploadMutation.isError) {
      resetUploadMutation()
    }
  }

  const voiceRecorder = useVoiceRecorder({
    onRecordingComplete: (recordedFile) => {
      setValue('file', recordedFile, { shouldValidate: true })
      clearUploadError()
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
      wasOpenRef.current = false
      hasAppliedDefaultModelRef.current = false
      resetVoiceRecorder()
      reset(buildInitialFormValues(readTranscriptionDefaults()))
      resetUploadMutation()
      return
    }

    const defaults = readTranscriptionDefaults()
    if (!wasOpenRef.current) {
      wasOpenRef.current = true
      setValue('language', defaults.defaultLanguage, { shouldValidate: true })
    }

    if (capabilities === undefined) {
      return
    }

    const isModelAvailable = (model: TranscriptionModel | null) =>
      model !== null &&
      orderedModels.some((item) => item.name === model && item.available)

    if (!hasAppliedDefaultModelRef.current) {
      hasAppliedDefaultModelRef.current = true
      const preferredModel =
        defaults.defaultModel === 'auto' ? null : defaults.defaultModel
      setValue(
        'modelName',
        isModelAvailable(preferredModel) ? preferredModel : firstAvailableModel,
        { shouldValidate: true },
      )
      void trigger('language')
      return
    }

    if (!isModelAvailable(getValues('modelName'))) {
      setValue('modelName', firstAvailableModel, { shouldValidate: true })
      void trigger('language')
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
    trigger,
  ])

  const selectedFile = useWatch({ control, name: 'file' })
  const selectedModel = useWatch({ control, name: 'modelName' })

  const hasAvailableModels = firstAvailableModel !== null
  const ffmpegAvailable = capabilities?.ffmpeg_available ?? false
  const prerequisiteWarning =
    capabilities !== undefined
      ? getPrerequisiteDescription(ffmpegAvailable, hasAvailableModels, () => {
          onOpenChange(false)
        })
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
    clearUploadError()
    void voiceRecorder.startRecording()
  }

  const handleDiscardRecording = () => {
    voiceRecorder.clearRecording()
    resetField('file')
    clearUploadError()
  }

  const locationDescription =
    activeFolderName !== null
      ? `Upload an audio or video recording into ${activeFolderName} to queue it for transcription.`
      : 'Upload an audio or video recording into this project to queue it for transcription.'

  const modelOptions: SelectOption<TranscriptionModel>[] = useMemo(
    () =>
      orderedModels.map((model) => ({
        value: model.name,
        selectedLabel: model.name,
        disabled: !model.available,
        label: (
          <span className="flex flex-1 items-center justify-between gap-2">
            <span className="font-mono text-xs">{model.name}</span>
            {!model.available ? (
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                <LockSimpleIcon className="size-3.5" aria-hidden="true" />
                <span>Unavailable</span>
              </span>
            ) : null}
          </span>
        ),
      })),
    [orderedModels],
  )

  const beforeForm = isCapabilitiesPending ? (
    <div role="status" className="flex flex-col gap-2">
      <span className="sr-only">Checking local transcription setup…</span>
      <Skeleton className="h-14 w-full rounded-lg" aria-hidden="true" />
    </div>
  ) : isCapabilitiesError ? (
    <InlineAlert
      variant="destructive"
      title="Could not check transcription setup"
      description="Unable to verify local ffmpeg and Transcription Model availability."
      action={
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
      }
    />
  ) : prerequisiteWarning !== null ? (
    <InlineAlert
      variant="warning"
      title="Transcription setup incomplete"
      description={prerequisiteWarning}
    />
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
              clearUploadError()
            }}
            voiceRecording={{
              status: voiceRecorder.status,
              elapsedSeconds: voiceRecorder.elapsedSeconds,
              previewUrl: voiceRecorder.previewUrl,
              error: voiceRecorder.error,
              onStart: handleStartRecording,
              onStop: voiceRecorder.stopRecording,
              onDiscard: handleDiscardRecording,
            }}
          />
        )}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={languageId}>Language</Label>
          <Controller
            control={control}
            name="language"
            render={({ field, fieldState }) => (
              <>
                <LanguageCombobox
                  id={languageId}
                  ariaLabel="Language"
                  ariaInvalid={fieldState.error !== undefined}
                  ariaDescribedBy={
                    fieldState.error !== undefined ? languageErrorId : undefined
                  }
                  value={field.value}
                  selectedModel={selectedModel}
                  disabled={uploadMutation.isPending}
                  onValueChange={(nextLanguage) => {
                    field.onChange(nextLanguage)
                    void trigger('language')
                  }}
                />
                {fieldState.error?.message !== undefined ? (
                  <p
                    id={languageErrorId}
                    role="alert"
                    className="text-xs text-destructive"
                  >
                    {fieldState.error.message}
                  </p>
                ) : null}
              </>
            )}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor={modelId}>Transcription Model</Label>
          <Controller
            control={control}
            name="modelName"
            render={({ field }) => (
              <SelectInput
                id={modelId}
                ariaLabel="Transcription Model"
                value={field.value ?? ''}
                placeholder="No models available"
                options={modelOptions}
                disabled={
                  uploadMutation.isPending ||
                  isCapabilitiesPending ||
                  isCapabilitiesError
                }
                onValueChange={(value) => {
                  field.onChange(value)
                  void trigger('language')
                }}
                triggerClassName="w-full"
              />
            )}
          />
        </div>
      </div>
    </FormDialog>
  )
}
