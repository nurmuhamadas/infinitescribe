import { useState } from 'react'
import {
  ArrowsClockwiseIcon,
  CheckCircleIcon,
  FolderSimpleIcon,
  MinusCircleIcon,
  TerminalWindowIcon,
} from '@phosphor-icons/react'

import { InlineAlert } from '@/components/common/inline-alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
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
  TRANSCRIPTION_MODELS,
  type TranscriptionModel,
  useSystemCapabilities,
} from '@/features/files'
import { cn } from '@/lib/utils'

import { ModelInstallDialog } from '../model-install-dialog'

const MODEL_DESCRIPTIONS: Record<TranscriptionModel, string> = {
  tiny: 'Fastest turnaround, lowest memory footprint.',
  base: 'Lightweight default for quick drafts and clear speech.',
  small: 'Balanced speed and accuracy for everyday recordings.',
  medium: 'Higher accuracy for longer or multi-speaker audio.',
  'large-v3': 'Highest accuracy for demanding audio and accents.',
  'large-v3-turbo': 'Near large-v3 accuracy with faster decoding.',
}

export function TranscriptionModelsSection() {
  const [selectedModel, setSelectedModel] = useState<TranscriptionModel | null>(
    null,
  )
  const [isInstallDialogOpen, setIsInstallDialogOpen] = useState(false)
  const { data, isPending, isError, isFetching, refetch } =
    useSystemCapabilities()

  const availabilityByModel = new Map<TranscriptionModel, boolean>(
    (data?.models ?? []).map((item) => [item.name, item.available]),
  )

  const installedCount = data
    ? TRANSCRIPTION_MODELS.filter(
        (model) => availabilityByModel.get(model) === true,
      ).length
    : null

  const handleRefresh = () => {
    void refetch()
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
          Check which local speech-to-text models are cached on this machine and
          install missing ones.
        </p>
        {installedCount !== null ? (
          <p className="pt-1 text-xs text-muted-foreground">
            {installedCount} of {TRANSCRIPTION_MODELS.length} installed
          </p>
        ) : null}
      </div>

      <div className="flex min-w-0 flex-col gap-4">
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
                  <TableHead>Status</TableHead>
                  <TableHead className="px-5 text-right">
                    Installation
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
                          <Skeleton className="h-5 w-20 rounded-full" />
                        </TableCell>
                        <TableCell className="px-5 py-3.5 text-right">
                          <Skeleton className="ml-auto h-8 w-28" />
                        </TableCell>
                      </TableRow>
                    ))
                  : TRANSCRIPTION_MODELS.map((model) => {
                      const isInstalled =
                        availabilityByModel.get(model) === true

                      return (
                        <TableRow key={model}>
                          <TableCell className="px-5 py-3.5 whitespace-normal">
                            <div className="flex flex-col gap-0.5">
                              <span className="font-mono text-sm font-medium text-foreground">
                                {model}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {MODEL_DESCRIPTIONS[model]}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="py-3.5">
                            {isInstalled ? (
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
                            <Button
                              type="button"
                              variant={isInstalled ? 'ghost' : 'outline'}
                              size="sm"
                              onClick={() => {
                                setSelectedModel(model)
                                setIsInstallDialogOpen(true)
                              }}
                            >
                              <TerminalWindowIcon
                                data-icon="inline-start"
                                aria-hidden="true"
                              />
                              How to install
                            </Button>
                          </TableCell>
                        </TableRow>
                      )
                    })}
              </TableBody>
            </Table>
          )}
        </div>
      </div>

      <ModelInstallDialog
        model={selectedModel}
        open={isInstallDialogOpen}
        whisperCacheDir={data?.whisper_cache_dir}
        onOpenChange={setIsInstallDialogOpen}
      />
    </section>
  )
}
