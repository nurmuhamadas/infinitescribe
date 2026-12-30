import { useState } from 'react'
import { useTranslation } from 'react-i18next'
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
import { getActiveLocale, INTL_LOCALE_MAP } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { resolveApiErrorMessage } from '@/utils/api-error'

import {
  getModelActionErrorMessage,
  useCancelModelDownload,
  useDeleteModel,
  useStartModelDownload,
} from '../../hooks/use-model-actions'
import { useModelDownloadEvents } from '../../hooks/use-model-download-events'
import { ManualInstallSection } from './manual-install-section'

type ActionErrorState =
  | {
      error: unknown
      fallbackKey: 'settings.models.cancelErrorFallback'
    }
  | {
      error: unknown
      fallbackKey:
        | 'settings.models.startErrorFallback'
        | 'settings.models.deleteErrorFallback'
      model: TranscriptionModel
    }

export function TranscriptionModelsSection() {
  const { t } = useTranslation()
  useModelDownloadEvents()

  const locale = getActiveLocale()
  const numberFormatter = new Intl.NumberFormat(INTL_LOCALE_MAP[locale])

  const [actionErrorState, setActionErrorState] =
    useState<ActionErrorState | null>(null)
  const [modelToDelete, setModelToDelete] = useState<TranscriptionModel | null>(
    null,
  )
  const [deleteErrorState, setDeleteErrorState] =
    useState<ActionErrorState | null>(null)

  const resolveActionError = (
    state: ActionErrorState | null,
  ): string | null => {
    if (state === null) {
      return null
    }
    const fallback =
      state.fallbackKey === 'settings.models.cancelErrorFallback'
        ? t(state.fallbackKey)
        : t(state.fallbackKey, { model: state.model })
    return getModelActionErrorMessage(state.error, fallback)
  }

  const actionError = resolveActionError(actionErrorState)
  const deleteError = resolveActionError(deleteErrorState)

  const resolveModelCapabilityError = (
    capability: ModelCapability,
  ): string | null => {
    if (!capability.error_code && !capability.error_message) {
      return null
    }
    return resolveApiErrorMessage({
      error_code: capability.error_code,
      error_params: capability.error_params,
      detail: capability.error_message,
    })
  }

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
    setActionErrorState(null)
    startDownload.mutate(model, {
      onError: (error) => {
        setActionErrorState({
          error,
          fallbackKey: 'settings.models.startErrorFallback',
          model,
        })
      },
    })
  }

  const handleCancel = () => {
    setActionErrorState(null)
    cancelDownload.mutate(undefined, {
      onError: (error) => {
        setActionErrorState({
          error,
          fallbackKey: 'settings.models.cancelErrorFallback',
        })
      },
    })
  }

  const handleConfirmDelete = () => {
    if (modelToDelete === null) {
      return
    }
    setDeleteErrorState(null)
    deleteModelMutation.mutate(modelToDelete, {
      onSuccess: () => {
        setModelToDelete(null)
      },
      onError: (error) => {
        setDeleteErrorState({
          error,
          fallbackKey: 'settings.models.deleteErrorFallback',
          model: modelToDelete,
        })
      },
    })
  }

  return (
    <section
      data-tour="settings-models"
      aria-labelledby="settings-models-heading"
      className="grid grid-cols-1 gap-6 border-t border-border pt-8 lg:grid-cols-[240px_1fr] lg:gap-10"
    >
      <div className="flex flex-col gap-1.5">
        <h2
          id="settings-models-heading"
          className="font-heading text-base font-semibold tracking-tight text-foreground"
        >
          {t('settings.models.heading')}
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {t('settings.models.description')}
        </p>
        {installedCount !== null ? (
          <p className="pt-1 text-xs text-muted-foreground">
            {t('settings.models.installedCount', {
              installed: numberFormatter.format(installedCount),
              total: numberFormatter.format(TRANSCRIPTION_MODELS.length),
            })}
          </p>
        ) : null}
      </div>

      <div className="flex min-w-0 flex-col gap-4">
        {actionError !== null ? (
          <InlineAlert
            variant="destructive"
            title={t('settings.models.actionFailedTitle')}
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
                <span>{t('settings.models.cacheDirLabel')}</span>
              </div>
              {isPending ? (
                <Skeleton className="h-4 w-64 max-w-full" />
              ) : data?.whisper_cache_dir ? (
                <code className="truncate font-mono text-xs text-foreground">
                  {data.whisper_cache_dir}
                </code>
              ) : (
                <span className="text-xs text-muted-foreground">
                  {t('settings.models.unavailable')}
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
              {isFetching
                ? t('settings.models.refreshing')
                : t('settings.models.refresh')}
            </Button>
          </div>

          {isError ? (
            <div className="p-5">
              <InlineAlert
                variant="destructive"
                title={t('settings.models.loadErrorTitle')}
                description={t('settings.models.loadErrorDescription')}
                action={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleRefresh}
                    disabled={isFetching}
                    className="shrink-0"
                  >
                    {t('common.retry')}
                  </Button>
                }
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="px-5">
                    {t('settings.models.columns.model')}
                  </TableHead>
                  <TableHead>{t('settings.models.columns.size')}</TableHead>
                  <TableHead>{t('settings.models.columns.status')}</TableHead>
                  <TableHead className="px-5 text-right">
                    {t('settings.models.columns.actions')}
                  </TableHead>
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
                      const modelErrorMessage = capability
                        ? resolveModelCapabilityError(capability)
                        : null

                      return (
                        <TableRow key={model}>
                          <TableCell className="px-5 py-3.5 whitespace-normal">
                            <div className="flex flex-col gap-1">
                              <span className="font-mono text-sm font-medium text-foreground">
                                {model}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {t(`settings.models.descriptions.${model}`)}
                              </span>
                              {isDownloading ? (
                                <div className="mt-1.5 flex max-w-xs flex-col gap-1">
                                  <Progress
                                    value={progressPercent}
                                    aria-label={t(
                                      'settings.models.progressAriaLabel',
                                      { model },
                                    )}
                                  />
                                  <span className="text-xs text-muted-foreground tabular-nums">
                                    {numberFormatter.format(progressPercent)}%
                                    {totalBytes > 0
                                      ? ` · ${formatFileSize(downloadedBytes)} / ${formatFileSize(totalBytes)}`
                                      : ''}
                                  </span>
                                </div>
                              ) : null}
                              {isFailed && modelErrorMessage ? (
                                <span className="text-xs text-destructive">
                                  {modelErrorMessage}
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
                                {t('settings.models.status.downloading')}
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
                                {t('settings.models.status.installed')}
                              </Badge>
                            ) : isFailed ? (
                              <Badge variant="destructive">
                                <WarningCircleIcon
                                  weight="fill"
                                  aria-hidden="true"
                                />
                                {t('settings.models.status.failed')}
                              </Badge>
                            ) : isCancelled ? (
                              <Badge
                                variant="outline"
                                className="text-muted-foreground"
                              >
                                <XCircleIcon aria-hidden="true" />
                                {t('settings.models.status.cancelled')}
                              </Badge>
                            ) : (
                              <Badge
                                variant="outline"
                                className="text-muted-foreground"
                              >
                                <MinusCircleIcon aria-hidden="true" />
                                {t('settings.models.status.missing')}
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
                                {t('common.cancel')}
                              </Button>
                            ) : isInstalled ? (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setDeleteErrorState(null)
                                  setModelToDelete(model)
                                }}
                                className="text-muted-foreground hover:text-destructive"
                              >
                                <TrashIcon
                                  data-icon="inline-start"
                                  aria-hidden="true"
                                />
                                {t('common.delete')}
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
                                {isFailed || isCancelled
                                  ? t('common.retry')
                                  : t('settings.models.download')}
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
            setDeleteErrorState(null)
          }
        }}
        title={
          <>
            {t('settings.models.deleteDialog.titlePrefix')}
            <span className="font-mono">{modelToDelete ?? ''}</span>
            {t('settings.models.deleteDialog.titleSuffix')}
          </>
        }
        description={t('settings.models.deleteDialog.description')}
        confirmLabel={t('settings.models.deleteDialog.confirm')}
        pendingLabel={t('settings.models.deleteDialog.pending')}
        variant="destructive"
        isPending={deleteModelMutation.isPending}
        errorTitle={t('settings.models.deleteDialog.errorTitle')}
        errorMessage={deleteError}
        onConfirm={handleConfirmDelete}
      />
    </section>
  )
}
