import { useId, useState, type SubmitEventHandler } from 'react'
import {
  ArrowClockwiseIcon,
  LockSimpleIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react'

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
  FILE_LANGUAGE_OPTIONS,
  TRANSCRIPTION_MODELS,
  type FileLanguage,
  type ModelCapability,
  type TranscriptionModel,
} from '../../types/file'
import { getLanguageLabel } from '../../utils/file-format'
import { FileDropZone } from './file-drop-zone'

export interface UploadFileDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  projectId: string
  activeFolderId: string | null
  activeFolderName: string | null
  onFileUploaded?: (() => Promise<void> | void) | undefined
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

  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [language, setLanguage] = useState<FileLanguage>('en')
  const [selectedModelName, setSelectedModelName] =
    useState<TranscriptionModel | null>(null)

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

  const availabilityByModel = new Map<TranscriptionModel, boolean>(
    capabilities?.models.map((item) => [item.name, item.available]) ?? [],
  )
  const orderedModels: ModelCapability[] = TRANSCRIPTION_MODELS.map((name) => ({
    name,
    available: availabilityByModel.get(name) ?? false,
  }))

  const firstAvailableModel =
    orderedModels.find((item) => item.available)?.name ?? null
  const isSelectedModelAvailable =
    selectedModelName !== null &&
    orderedModels.some(
      (item) => item.name === selectedModelName && item.available,
    )
  const effectiveModelName = isSelectedModelAvailable
    ? selectedModelName
    : firstAvailableModel

  const hasAvailableModels = firstAvailableModel !== null
  const ffmpegAvailable = capabilities?.ffmpeg_available ?? false
  const prerequisiteWarning =
    capabilities !== undefined
      ? getPrerequisiteMessage(ffmpegAvailable, hasAvailableModels)
      : null

  const isPrerequisitesBlocked =
    isCapabilitiesPending || isCapabilitiesError || prerequisiteWarning !== null

  const isSubmitDisabled =
    isPrerequisitesBlocked ||
    selectedFile === null ||
    fileError !== null ||
    effectiveModelName === null

  const resetForm = () => {
    setSelectedFile(null)
    setFileError(null)
    setLanguage('en')
    setSelectedModelName(null)
    uploadMutation.reset()
  }

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      resetForm()
    }
    onOpenChange(nextOpen)
  }

  const handleSubmit: SubmitEventHandler<HTMLFormElement> = (event) => {
    event.preventDefault()
    if (isSubmitDisabled) {
      return
    }

    uploadMutation.mutate(
      {
        file: selectedFile,
        language,
        modelName: effectiveModelName,
      },
      {
        onSuccess: () => {
          handleOpenChange(false)
        },
      },
    )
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
      onOpenChange={handleOpenChange}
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
      onSubmit={handleSubmit}
    >
      <FileDropZone
        selectedFile={selectedFile}
        validationError={fileError}
        disabled={uploadMutation.isPending}
        onFileSelected={(file, error) => {
          setSelectedFile(file)
          setFileError(error)
          if (uploadMutation.isError) {
            uploadMutation.reset()
          }
        }}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={languageId}>Language</Label>
          <Select
            value={language}
            disabled={uploadMutation.isPending}
            onValueChange={(value) => {
              if (value !== null) {
                setLanguage(value)
              }
            }}
          >
            <SelectTrigger
              id={languageId}
              aria-label="Language"
              className="w-full"
            >
              <SelectValue>{getLanguageLabel(language)}</SelectValue>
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
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor={modelId}>Transcription Model</Label>
          <Select
            value={effectiveModelName ?? ''}
            disabled={
              uploadMutation.isPending ||
              isCapabilitiesPending ||
              isCapabilitiesError
            }
            onValueChange={(value) => {
              if (value !== null && value !== '') {
                setSelectedModelName(value as TranscriptionModel)
              }
            }}
          >
            <SelectTrigger
              id={modelId}
              aria-label="Transcription Model"
              className="w-full"
            >
              <SelectValue placeholder="No models available">
                {effectiveModelName ?? 'No models available'}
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
                      <span className="font-mono text-xs">{model.name}</span>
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
        </div>
      </div>
    </FormDialog>
  )
}
