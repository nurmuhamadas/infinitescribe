import { useEffect, useRef } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, useWatch } from 'react-hook-form'

import { FormDialog } from '@/components/common/form-dialog'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { extractApiDetail, mapApiMutationError } from '@/utils/api-error'

import { useExportTranscript } from '../hooks/use-export-transcript'
import {
  DEFAULT_EXPORT_TRANSCRIPT_VALUES,
  EXPORT_FORMATS,
  exportTranscriptSchema,
  type ExportFormat,
  type ExportTranscriptFormValues,
  type ExportTranscriptPayload,
} from '../schemas/export-transcript'
import type { ProjectFile } from '../types/file'

export interface ExportTranscriptDialogProps {
  projectId: string
  file: ProjectFile | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

const FORMAT_LABELS: Record<ExportFormat, { label: string; hint: string }> = {
  txt: { label: 'TXT', hint: 'Plain text, one segment per line' },
  csv: { label: 'CSV', hint: 'Spreadsheet with start, end, text' },
  srt: { label: 'SRT', hint: 'Subtitles with timestamps' },
}

const getExportErrorMessage = (error: unknown): string =>
  mapApiMutationError(
    error,
    (apiError) =>
      extractApiDetail(apiError.body) ??
      'Could not export transcript. Please try again.',
    { preferServerDetail: true },
  )

export function ExportTranscriptDialog({
  projectId,
  file,
  open,
  onOpenChange,
}: ExportTranscriptDialogProps) {
  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ExportTranscriptFormValues, unknown, ExportTranscriptPayload>({
    resolver: zodResolver(exportTranscriptSchema),
    defaultValues: DEFAULT_EXPORT_TRANSCRIPT_VALUES,
    mode: 'onChange',
  })

  const selectedFormats = useWatch({ control, name: 'formats' })
  const exportMutation = useExportTranscript(projectId)
  const { isPending, isError, error } = exportMutation
  const resetMutation = exportMutation.reset
  const initializedSessionRef = useRef<string | null>(null)

  useEffect(() => {
    if (!open || file === null) {
      initializedSessionRef.current = null
      reset(DEFAULT_EXPORT_TRANSCRIPT_VALUES)
      resetMutation()
      return
    }

    if (initializedSessionRef.current === file.id) {
      return
    }
    initializedSessionRef.current = file.id

    reset(DEFAULT_EXPORT_TRANSCRIPT_VALUES)
    resetMutation()
  }, [open, file, reset, resetMutation])

  const onSubmit = (payload: ExportTranscriptPayload) => {
    if (file === null) {
      return
    }
    exportMutation.mutate(
      {
        fileId: file.id,
        fileName: file.name,
        payload,
      },
      {
        onSuccess: () => {
          onOpenChange(false)
        },
      },
    )
  }

  return (
    <FormDialog
      open={open && file !== null}
      onOpenChange={onOpenChange}
      title="Export Transcript"
      description={
        file !== null
          ? `Choose formats and segmentation limits for ${file.name}.`
          : 'Choose formats and segmentation limits.'
      }
      submitLabel="Export"
      pendingLabel="Exporting…"
      isPending={isPending}
      submitDisabled={selectedFormats.length === 0}
      errorTitle="Could not export transcript"
      errorMessage={isError ? getExportErrorMessage(error) : null}
      onSubmit={(event) => {
        void handleSubmit(onSubmit)(event)
      }}
    >
      <fieldset className="flex flex-col gap-2" disabled={isPending}>
        <legend className="text-sm font-medium text-foreground">Formats</legend>
        <p className="text-xs text-muted-foreground">
          Select one format for a direct download, or multiple to download a
          .zip bundle.
        </p>
        <Controller
          control={control}
          name="formats"
          render={({ field }) => (
            <div className="mt-1 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {EXPORT_FORMATS.map((fmt) => {
                const checkboxId = `export-format-${fmt}`
                const isChecked = field.value.includes(fmt)
                const meta = FORMAT_LABELS[fmt]

                return (
                  <label
                    key={fmt}
                    htmlFor={checkboxId}
                    className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border bg-background p-2.5 transition-colors hover:bg-muted/40 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring/40 has-[data-checked]:border-primary has-[data-checked]:bg-primary/4"
                  >
                    <Checkbox
                      id={checkboxId}
                      checked={isChecked}
                      disabled={isPending}
                      onCheckedChange={(checked) => {
                        const next = checked
                          ? [...field.value, fmt]
                          : field.value.filter((item) => item !== fmt)
                        field.onChange(next)
                      }}
                    />
                    <span className="flex min-w-0 flex-col gap-0.5 leading-tight">
                      <span className="text-sm font-medium text-foreground">
                        {meta.label}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {meta.hint}
                      </span>
                    </span>
                  </label>
                )
              })}
            </div>
          )}
        />
        {errors.formats?.message !== undefined ? (
          <p role="alert" className="text-xs text-destructive">
            {errors.formats.message}
          </p>
        ) : null}
      </fieldset>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="export-max-words">Max Words Per Segment</Label>
          <Input
            id="export-max-words"
            type="number"
            min={1}
            step={1}
            aria-invalid={errors.max_words !== undefined}
            aria-describedby={
              errors.max_words !== undefined
                ? 'export-max-words-error'
                : undefined
            }
            disabled={isPending}
            {...register('max_words', { valueAsNumber: true })}
          />
          {errors.max_words?.message !== undefined ? (
            <p
              id="export-max-words-error"
              role="alert"
              className="text-xs text-destructive"
            >
              {errors.max_words.message}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="export-max-duration">Max Duration Per Segment</Label>
          <Input
            id="export-max-duration"
            type="number"
            min={0.5}
            step="any"
            aria-invalid={errors.max_duration !== undefined}
            aria-describedby={
              errors.max_duration !== undefined
                ? 'export-max-duration-error'
                : undefined
            }
            disabled={isPending}
            {...register('max_duration', { valueAsNumber: true })}
          />
          {errors.max_duration?.message !== undefined ? (
            <p
              id="export-max-duration-error"
              role="alert"
              className="text-xs text-destructive"
            >
              {errors.max_duration.message}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="export-max-chars">Max Characters Per Segment</Label>
          <Input
            id="export-max-chars"
            type="number"
            min={1}
            step={1}
            aria-invalid={errors.max_chars !== undefined}
            aria-describedby={
              errors.max_chars !== undefined
                ? 'export-max-chars-error'
                : undefined
            }
            disabled={isPending}
            {...register('max_chars', { valueAsNumber: true })}
          />
          {errors.max_chars?.message !== undefined ? (
            <p
              id="export-max-chars-error"
              role="alert"
              className="text-xs text-destructive"
            >
              {errors.max_chars.message}
            </p>
          ) : null}
        </div>
      </div>

      <Controller
        control={control}
        name="sentence_aware"
        render={({ field }) => (
          <label
            htmlFor="export-sentence-aware"
            className="flex cursor-pointer items-center gap-2.5 text-sm text-foreground"
          >
            <Checkbox
              id="export-sentence-aware"
              checked={field.value}
              disabled={isPending}
              onCheckedChange={(checked) => {
                field.onChange(checked)
              }}
            />
            <span>Sentence-Aware Segmentation</span>
          </label>
        )}
      />
    </FormDialog>
  )
}
