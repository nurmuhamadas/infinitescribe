import { useState } from 'react'
import {
  ArrowsClockwiseIcon,
  CheckCircleIcon,
  DownloadSimpleIcon,
  FolderSimpleIcon,
  MinusCircleIcon,
  TrashIcon,
  WarningCircleIcon,
  XCircleIcon,
} from '@phosphor-icons/react'

import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { InlineAlert } from '@/components/common/inline-alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  formatFileSize,
  type ModelCapability,
  TRANSCRIPTION_MODELS,
  type TranscriptionModel,
  useSystemCapabilities,
} from '@/features/files'
import { cn } from '@/lib/utils'

import {
  getModelActionErrorMessage,
  useCancelModelDownload,
  useDeleteModel,
  useStartModelDownload,
} from '../../hooks/use-model-actions'
import { useModelDownloadEvents } from '../../hooks/use-model-download-events'
import { ManualInstallSection } from './manual-install-section'

const MODEL_DESCRIPTIONS: Record<TranscriptionModel, string> = {
  tiny: 'Fastest turnaround, lowest memory footprint.',
  base: 'Lightweight default for quick drafts and clear speech.',
  small: 'Balanced speed and accuracy for everyday recordings.',
  medium: 'Higher accuracy for longer or multi-speaker audio.',
  'large-v3': 'Highest accuracy for demanding audio and accents.',
  'large-v3-turbo': 'Near large-v3 accuracy with faster decoding.',
}

export function TranscriptionModelsSection() {
  useModelDownloadEvents()

  const [actionError, setActionError] = useState<string | null>(null)
  const [modelToDelete, setModelToDelete] = useState<TranscriptionModel | null>(
    null,
  )
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const { data, isPending, isError, isFetching, refetch } =
    useSystemCapabilities()
  const startDownload = useStartModelDownload()
  const cancelDownload = useCancelModelDownload()
  const deleteModelMutation = useDeleteModel()

  const capabilitiesByModel = new Map<TranscriptionModel, ModelCapability>(
    (data?.models ?? []).map((item) => [item.name, item]),
  )

  const activeDownloadModel =
    (data?.models ?? []).find((item) => item.download_status === 'downloading')
      ?.name ?? null

  const installedCount = data
    ? TRANSCRIPTION_MODELS.filter(
        (model) => capabilitiesByModel.get(model)?.available === true,
      ).length
    : null

  const firstMissingModel =
    TRANSCRIPTION_MODELS.find(
      (model) => capabilitiesByModel.get(model)?.available !== true,
    ) ?? 'small'

  const handleRefresh = () => {
    void refetch()
  }

  const handleDownload = (model: TranscriptionModel) => {
    setActionError(null)
    startDownload.mutate(model, {
      onError: (error) => {
        setActionError(
          getModelActionErrorMessage(
            error,
            `Could not start downloading ${model}.`,
          ),
        )
      },
    })
  }

  const handleCancel = () => {
    setActionError(null)
    cancelDownload.mutate(undefined, {
      onError: (error) => {
        setActionError(
          getModelActionErrorMessage(error, 'Could not cancel model download.'),
        )
      },
    })
  }

  const handleConfirmDelete = () => {
    if (modelToDelete === null) {
      return
    }
    setDeleteError(null)
    deleteModelMutation.mutate(modelToDelete, {
      onSuccess: () => {
        setModelToDelete(null)
      },
      onError: (error) => {
        setDeleteError(
          getModelActionErrorMessage(
            error,
            `Could not delete ${modelToDelete}.`,
          ),
        )
      },
    })
  }

  return (
    <section
      aria-labelledby="settings-models-heading"
      className="grid grid-cols-1 gap-6 border-t border-border pt-8 lg:grid-cols-[240px_1fr] lg:gap-10"
    >
      <div className="flex flex-col gap-1.5">
        <h2
          id="settings-models-heading"
          className="font-heading text-base font-semibold tracking-tight text-foreground"
        >
          Transcription Models
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Download, monitor, and remove local speech-to-text models cached on
          this machine.
        </p>
        {installedCount !== null ? (
          <p className="pt-1 text-xs text-muted-foreground">
            {installedCount} of {TRANSCRIPTION_MODELS.length} installed
          </p>
        ) : null}
      </div>

      <div className="flex min-w-0 flex-col gap-4">
        {actionError !== null ? (
          <InlineAlert
            variant="destructive"
            title="Model download action failed"
            description={actionError}
          />
        ) : null}

        <div className="flex flex-col gap-3 rounded-lg border border-border bg-card">
          <div className="flex flex-col gap-3 border-b border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <FolderSimpleIcon
                  className="size-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span>Whisper cache directory</span>
              </div>
              {isPending ? (
                <Skeleton className="h-4 w-64 max-w-full" />
              ) : data?.whisper_cache_dir ? (
                <code className="truncate font-mono text-xs text-foreground">
                  {data.whisper_cache_dir}
                </code>
              ) : (
                <span className="text-xs text-muted-foreground">
                  Unavailable
                </span>
              )}
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={isFetching}
              className="w-fit shrink-0"
            >
              <ArrowsClockwiseIcon
                data-icon="inline-start"
                className={cn(isFetching && 'animate-spin')}
                aria-hidden="true"
              />
              {isFetching ? 'Refreshing…' : 'Refresh'}
            </Button>
          </div>

          {isError ? (
            <div className="p-5">
              <InlineAlert
                variant="destructive"
                title="Could not check Transcription Model availability"
                description="Unable to reach the backend capabilities endpoint. Make sure the backend server is running and try again."
                action={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleRefresh}
                    disabled={isFetching}
                    className="shrink-0"
                  >
                    Retry
                  </Button>
                }
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="px-5">Model</TableHead>
                  <TableHead>Size</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="px-5 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isPending
                  ? TRANSCRIPTION_MODELS.map((model) => (
                      <TableRow key={model} className="hover:bg-transparent">
                        <TableCell className="px-5 py-3.5">
                          <div className="flex flex-col gap-1.5">
                            <Skeleton className="h-4 w-24" />
                            <Skeleton className="h-3 w-52 max-w-full" />
                          </div>
                        </TableCell>
                        <TableCell className="py-3.5">
                          <Skeleton className="h-4 w-16" />
                        </TableCell>
                        <TableCell className="py-3.5">
                          <Skeleton className="h-5 w-20 rounded-full" />
                        </TableCell>
                        <TableCell className="px-5 py-3.5 text-right">
                          <Skeleton className="ml-auto h-8 w-24" />
                        </TableCell>
                      </TableRow>
                    ))
                  : TRANSCRIPTION_MODELS.map((model) => {
                      const capability = capabilitiesByModel.get(model)
                      const isInstalled = capability?.available === true
                      const downloadStatus =
                        capability?.download_status ?? 'idle'
                      const isDownloading = downloadStatus === 'downloading'
                      const isFailed = downloadStatus === 'failed'
                      const isCancelled = downloadStatus === 'cancelled'
                      const anotherModelDownloading =
                        activeDownloadModel !== null &&
                        activeDownloadModel !== model
                      const estimatedSize =
                        capability?.estimated_size_bytes ?? 0
                      const progressPercent = capability?.progress_percent ?? 0
                      const downloadedBytes = capability?.downloaded_bytes ?? 0
                      const totalBytes =
                        capability?.total_bytes ?? estimatedSize

                      return (
                        <TableRow key={model}>
                          <TableCell className="px-5 py-3.5 whitespace-normal">
                            <div className="flex flex-col gap-1">
                              <span className="font-mono text-sm font-medium text-foreground">
                                {model}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {MODEL_DESCRIPTIONS[model]}
                              </span>
                              {isDownloading ? (
                                <div className="mt-1.5 flex max-w-xs flex-col gap-1">
                                  <Progress
                                    value={progressPercent}
                                    aria-label={`Downloading ${model}`}
                                  />
                                  <span className="text-xs text-muted-foreground tabular-nums">
                                    {progressPercent}%
                                    {totalBytes > 0
                                      ? ` · ${formatFileSize(downloadedBytes)} / ${formatFileSize(totalBytes)}`
                                      : ''}
                                  </span>
                                </div>
                              ) : null}
                              {isFailed && capability?.error_message ? (
                                <span className="text-xs text-destructive">
                                  {capability.error_message}
                                </span>
                              ) : null}
                            </div>
                          </TableCell>

                          <TableCell className="py-3.5 text-xs text-muted-foreground tabular-nums">
                            {estimatedSize > 0
                              ? `~${formatFileSize(estimatedSize)}`
                              : '—'}
                          </TableCell>

                          <TableCell className="py-3.5">
                            {isDownloading ? (
                              <Badge variant="secondary">
                                <ArrowsClockwiseIcon
                                  className="animate-spin"
                                  aria-hidden="true"
                                />
                                Downloading
                              </Badge>
                            ) : isInstalled ? (
                              <Badge
                                variant="secondary"
                                className="border-emerald-500/25 bg-emerald-500/12 text-emerald-700 dark:border-emerald-400/25 dark:bg-emerald-500/15 dark:text-emerald-300"
                              >
                                <CheckCircleIcon
                                  weight="fill"
                                  aria-hidden="true"
                                />
                                Installed
                              </Badge>
                            ) : isFailed ? (
                              <Badge variant="destructive">
                                <WarningCircleIcon
                                  weight="fill"
                                  aria-hidden="true"
                                />
                                Failed
                              </Badge>
                            ) : isCancelled ? (
                              <Badge
                                variant="outline"
                                className="text-muted-foreground"
                              >
                                <XCircleIcon aria-hidden="true" />
                                Cancelled
                              </Badge>
                            ) : (
                              <Badge
                                variant="outline"
                                className="text-muted-foreground"
                              >
                                <MinusCircleIcon aria-hidden="true" />
                                Missing
                              </Badge>
                            )}
                          </TableCell>

                          <TableCell className="px-5 py-3.5 text-right">
                            {isDownloading ? (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={handleCancel}
                                disabled={cancelDownload.isPending}
                              >
                                Cancel
                              </Button>
                            ) : isInstalled ? (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setDeleteError(null)
                                  setModelToDelete(model)
                                }}
                                disabled={isDownloading}
                                className="text-muted-foreground hover:text-destructive"
                              >
                                <TrashIcon
                                  data-icon="inline-start"
                                  aria-hidden="true"
                                />
                                Delete
                              </Button>
                            ) : (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  handleDownload(model)
                                }}
                                disabled={
                                  anotherModelDownloading ||
                                  startDownload.isPending
                                }
                              >
                                <DownloadSimpleIcon
                                  data-icon="inline-start"
                                  aria-hidden="true"
                                />
                                {isFailed || isCancelled ? 'Retry' : 'Download'}
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      )
                    })}
              </TableBody>
            </Table>
          )}
        </div>

        <ManualInstallSection
          defaultModel={firstMissingModel}
          whisperCacheDir={data?.whisper_cache_dir}
        />
      </div>

      <ConfirmDialog
        open={modelToDelete !== null}
        onOpenChange={(open) => {
          if (!open) {
            setModelToDelete(null)
            setDeleteError(null)
          }
        }}
        title={
          <>
            Delete <span className="font-mono">{modelToDelete ?? ''}</span>{' '}
            model?
          </>
        }
        description="This removes the cached model weights from disk to reclaim space. You can download it again later from Settings."
        confirmLabel="Delete"
        pendingLabel="Deleting…"
        variant="destructive"
        isPending={deleteModelMutation.isPending}
        errorTitle="Could not delete Transcription Model"
        errorMessage={deleteError}
        onConfirm={handleConfirmDelete}
      />
    </section>
  )
}
