import { useState } from 'react'
import {
  CheckCircleIcon,
  CpuIcon,
  FilmStripIcon,
  FolderSimpleIcon,
  HardDrivesIcon,
  PlugsConnectedIcon,
  TerminalWindowIcon,
  UploadSimpleIcon,
  WarningCircleIcon,
  WrenchIcon,
} from '@phosphor-icons/react'

import { InlineAlert } from '@/components/common/inline-alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { formatFileSize, useSystemCapabilities } from '@/features/files'
import { useHealth } from '@/features/health'

import { FfmpegInstallDialog } from '../ffmpeg-install-dialog'
import { ProcessingUnitTroubleshootDialog } from '../processing-unit-troubleshoot-dialog'

const formatProcessingUnitLabel = (
  computeDevice: 'cuda' | 'cpu',
  cudaDeviceCount: number,
): string => {
  if (computeDevice === 'cuda') {
    const unit = cudaDeviceCount === 1 ? 'device' : 'devices'
    return `NVIDIA GPU (CUDA · ${String(cudaDeviceCount)} ${unit})`
  }
  return 'CPU'
}

export function SystemRequirementsSection() {
  const [isFfmpegDialogOpen, setIsFfmpegDialogOpen] = useState(false)
  const [isTroubleshootDialogOpen, setIsTroubleshootDialogOpen] =
    useState(false)
  const { data, isPending, isError, isFetching, refetch } =
    useSystemCapabilities()
  const healthQuery = useHealth()

  const handleRefresh = () => {
    void refetch()
  }

  return (
    <section
      aria-labelledby="settings-system-heading"
      className="grid grid-cols-1 gap-6 border-t border-border pt-8 lg:grid-cols-[240px_1fr] lg:gap-10"
    >
      <div className="flex flex-col gap-1.5">
        <h2
          id="settings-system-heading"
          className="font-heading text-base font-semibold tracking-tight text-foreground"
        >
          System Requirements &amp; Runtime
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Inspect local media dependencies, active Processing Unit status, and
          backend runtime configuration.
        </p>
      </div>

      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card">
          {isError ? (
            <div className="p-5">
              <InlineAlert
                variant="destructive"
                title="Could not check system requirements"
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
            <>
              {/* ffmpeg / ffprobe */}
              <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <FilmStripIcon
                      className="size-4 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <span className="text-sm font-medium text-foreground">
                      ffmpeg / ffprobe
                    </span>
                    {isPending ? (
                      <Skeleton className="h-5 w-20 rounded-full" />
                    ) : data.ffmpeg_available ? (
                      <Badge
                        variant="secondary"
                        className="border-emerald-500/25 bg-emerald-500/12 text-emerald-700 dark:border-emerald-400/25 dark:bg-emerald-500/15 dark:text-emerald-300"
                      >
                        <CheckCircleIcon weight="fill" aria-hidden="true" />
                        Available
                      </Badge>
                    ) : (
                      <Badge variant="destructive">
                        <WarningCircleIcon weight="fill" aria-hidden="true" />
                        Missing
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Required on the backend host to validate and decode audio
                    and video recordings.
                  </p>
                </div>

                <Button
                  type="button"
                  variant={data?.ffmpeg_available ? 'ghost' : 'outline'}
                  size="sm"
                  onClick={() => {
                    setIsFfmpegDialogOpen(true)
                  }}
                  className="w-fit shrink-0"
                >
                  <TerminalWindowIcon
                    data-icon="inline-start"
                    aria-hidden="true"
                  />
                  Install instructions
                </Button>
              </div>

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
                        Processing Unit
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
                              ? 'border-emerald-500/25 bg-emerald-500/12 text-emerald-700 dark:border-emerald-400/25 dark:bg-emerald-500/15 dark:text-emerald-300'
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
                      Hardware used by faster-whisper / CTranslate2 for local
                      transcription.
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
                    Troubleshoot / How to fix
                  </Button>
                </div>

                {!isPending && data.compute_warning ? (
                  <InlineAlert
                    variant="warning"
                    title="Processing Unit warning"
                    description={data.compute_warning}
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
                    <span>Storage directory</span>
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
                    <span>Max upload size</span>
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
                Backend API
              </span>
            </div>

            <div className="flex items-center gap-2">
              {healthQuery.isPending ? (
                <Skeleton className="h-5 w-24 rounded-full" />
              ) : healthQuery.isError ? (
                <Badge variant="destructive">
                  <HardDrivesIcon aria-hidden="true" />
                  Disconnected
                </Badge>
              ) : (
                <Badge
                  variant="secondary"
                  className="border-emerald-500/25 bg-emerald-500/12 text-emerald-700 dark:border-emerald-400/25 dark:bg-emerald-500/15 dark:text-emerald-300"
                >
                  <CheckCircleIcon weight="fill" aria-hidden="true" />
                  Connected
                </Badge>
              )}
            </div>
          </div>
        </div>
      </div>

      <FfmpegInstallDialog
        open={isFfmpegDialogOpen}
        onOpenChange={setIsFfmpegDialogOpen}
      />
      <ProcessingUnitTroubleshootDialog
        open={isTroubleshootDialogOpen}
        onOpenChange={setIsTroubleshootDialogOpen}
      />
    </section>
  )
}
