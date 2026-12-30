import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  CheckCircleIcon,
  CpuIcon,
  FolderSimpleIcon,
  HardDrivesIcon,
  PlugsConnectedIcon,
  UploadSimpleIcon,
  WrenchIcon,
} from '@phosphor-icons/react'

import { InlineAlert } from '@/components/common/inline-alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  type ComputeDevice,
  formatFileSize,
  type SystemCapabilities,
  useSystemCapabilities,
} from '@/features/files'
import { useHealth } from '@/features/health'
import { getActiveLocale, INTL_LOCALE_MAP } from '@/lib/i18n'
import { resolveI18nCode } from '@/utils/api-error'

import { ProcessingUnitTroubleshootDialog } from '../processing-unit-troubleshoot-dialog'

const HEALTHY_BADGE_CLASS_NAME =
  'border-emerald-500/25 bg-emerald-500/12 text-emerald-700 dark:border-emerald-400/25 dark:bg-emerald-500/15 dark:text-emerald-300'

const resolveComputeWarning = (data: SystemCapabilities): string | null =>
  resolveI18nCode(
    'errors.warnings',
    data.compute_warning_code,
    data.compute_warning_params,
  ) ?? data.compute_warning

export function SystemRequirementsSection() {
  const { t } = useTranslation()
  const locale = getActiveLocale()
  const numberFormatter = new Intl.NumberFormat(INTL_LOCALE_MAP[locale])
  const [isTroubleshootDialogOpen, setIsTroubleshootDialogOpen] =
    useState(false)
  const { data, isPending, isError, isFetching, refetch } =
    useSystemCapabilities()
  const healthQuery = useHealth()

  const formatProcessingUnitLabel = (
    computeDevice: ComputeDevice,
    cudaDeviceCount: number,
  ): string => {
    if (computeDevice === 'cuda') {
      return t('settings.system.cudaLabel', {
        count: cudaDeviceCount,
        formattedCount: numberFormatter.format(cudaDeviceCount),
      })
    }
    return t('settings.system.cpuLabel')
  }

  const handleRefresh = () => {
    void refetch()
  }

  const computeWarning = data ? resolveComputeWarning(data) : null

  return (
    <section
      data-tour="settings-system"
      aria-labelledby="settings-system-heading"
      className="grid grid-cols-1 gap-6 border-t border-border pt-8 lg:grid-cols-[240px_1fr] lg:gap-10"
    >
      <div className="flex flex-col gap-1.5">
        <h2
          id="settings-system-heading"
          className="font-heading text-base font-semibold tracking-tight text-foreground"
        >
          {t('settings.system.heading')}
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {t('settings.system.description')}
        </p>
      </div>

      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card">
          {isError ? (
            <div className="p-5">
              <InlineAlert
                variant="destructive"
                title={t('settings.system.loadErrorTitle')}
                description={t('settings.system.loadErrorDescription')}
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
            <>
              {/* Processing Unit */}
              <div className="flex flex-col gap-3 px-5 py-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <CpuIcon
                        className="size-4 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <span className="text-sm font-medium text-foreground">
                        {t('settings.system.processingUnit')}
                      </span>
                      {isPending ? (
                        <Skeleton className="h-5 w-28 rounded-full" />
                      ) : (
                        <Badge
                          variant={
                            data.compute_device === 'cuda'
                              ? 'secondary'
                              : 'outline'
                          }
                          className={
                            data.compute_device === 'cuda'
                              ? HEALTHY_BADGE_CLASS_NAME
                              : 'text-muted-foreground'
                          }
                        >
                          {formatProcessingUnitLabel(
                            data.compute_device,
                            data.cuda_device_count,
                          )}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {t('settings.system.processingUnitDescription')}
                    </p>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setIsTroubleshootDialogOpen(true)
                    }}
                    className="w-fit shrink-0"
                  >
                    <WrenchIcon data-icon="inline-start" aria-hidden="true" />
                    {t('settings.system.troubleshootButton')}
                  </Button>
                </div>

                {!isPending && computeWarning ? (
                  <InlineAlert
                    variant="warning"
                    title={t('settings.system.warningTitle')}
                    description={computeWarning}
                    action={
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setIsTroubleshootDialogOpen(true)
                        }}
                        className="shrink-0"
                      >
                        {t('settings.system.howToFix')}
                      </Button>
                    }
                  />
                ) : null}
              </div>

              {/* Runtime summary */}
              <div className="grid grid-cols-1 gap-4 px-5 py-4 sm:grid-cols-2">
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <FolderSimpleIcon
                      className="size-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{t('settings.system.storageDirLabel')}</span>
                  </div>
                  {isPending ? (
                    <Skeleton className="h-4 w-56 max-w-full" />
                  ) : (
                    <code className="truncate font-mono text-xs text-foreground">
                      {data.storage_dir}
                    </code>
                  )}
                </div>

                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <UploadSimpleIcon
                      className="size-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{t('settings.system.maxUploadSizeLabel')}</span>
                  </div>
                  {isPending ? (
                    <Skeleton className="h-4 w-24" />
                  ) : (
                    <span className="font-mono text-xs text-foreground">
                      {formatFileSize(data.max_upload_size_bytes)}
                    </span>
                  )}
                </div>
              </div>
            </>
          )}

          {/* Backend API connection status */}
          <div className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <PlugsConnectedIcon
                className="size-4 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
              <span className="text-sm font-medium text-foreground">
                {t('settings.system.backendApi')}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {healthQuery.isPending ? (
                <Skeleton className="h-5 w-24 rounded-full" />
              ) : healthQuery.isError ? (
                <Badge variant="destructive">
                  <HardDrivesIcon aria-hidden="true" />
                  {t('settings.system.disconnected')}
                </Badge>
              ) : (
                <Badge variant="secondary" className={HEALTHY_BADGE_CLASS_NAME}>
                  <CheckCircleIcon weight="fill" aria-hidden="true" />
                  {t('settings.system.connected')}
                </Badge>
              )}
            </div>
          </div>
        </div>
      </div>

      <ProcessingUnitTroubleshootDialog
        open={isTroubleshootDialogOpen}
        onOpenChange={setIsTroubleshootDialogOpen}
      />
    </section>
  )
}
