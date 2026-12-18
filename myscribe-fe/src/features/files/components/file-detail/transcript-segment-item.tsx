import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { PencilSimpleIcon, PlayIcon } from '@phosphor-icons/react'
import { useForm } from 'react-hook-form'

import { InlineAlert } from '@/components/common/inline-alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { extractApiDetail, mapApiMutationError } from '@/utils/api-error'

import { useUpdateSegment } from '../../hooks/use-update-segment'
import {
  type EditSegmentFormPayload,
  type EditSegmentFormValues,
  editSegmentSchema,
} from '../../schemas/edit-segment'
import type { TranscriptSegment } from '../../types/file'
import { formatTimestamp } from '../../utils/file-format'

export interface TranscriptSegmentItemProps {
  projectId: string
  fileId: string
  segment: TranscriptSegment
  isActive: boolean
  onSeek: (startSeconds: number) => void
}

const getSaveErrorMessage = (error: unknown): string =>
  mapApiMutationError(
    error,
    (apiError) =>
      extractApiDetail(apiError.body) ??
      'Could not save segment changes. Please try again.',
  )

export function TranscriptSegmentItem({
  projectId,
  fileId,
  segment,
  isActive,
  onSeek,
}: TranscriptSegmentItemProps) {
  const [isEditing, setIsEditing] = useState(false)
  const updateSegmentMutation = useUpdateSegment(projectId, fileId)

  const form = useForm<EditSegmentFormValues, unknown, EditSegmentFormPayload>({
    resolver: zodResolver(editSegmentSchema),
    defaultValues: { text: segment.text },
  })

  const startLabel = formatTimestamp(segment.start_seconds)
  const endLabel = formatTimestamp(segment.end_seconds)

  const handleStartEdit = () => {
    updateSegmentMutation.reset()
    form.reset({ text: segment.text })
    setIsEditing(true)
  }

  const handleCancelEdit = () => {
    if (updateSegmentMutation.isPending) {
      return
    }
    updateSegmentMutation.reset()
    form.reset({ text: segment.text })
    setIsEditing(false)
  }

  const handleSubmit = form.handleSubmit(async (payload) => {
    try {
      await updateSegmentMutation.mutateAsync({
        segmentId: segment.id,
        text: payload.text,
      })
      setIsEditing(false)
    } catch {
      // Mutation error state is rendered inline via InlineAlert.
    }
  })

  const textError = form.formState.errors.text?.message

  return (
    <li
      data-segment-id={segment.id}
      data-active={isActive ? 'true' : 'false'}
      aria-current={isActive ? 'true' : undefined}
      className={cn(
        'group flex flex-col gap-1.5 rounded-xl border px-4 py-3 transition-colors sm:flex-row sm:items-start sm:gap-4',
        isActive
          ? 'border-primary/40 bg-primary/6 ring-1 ring-primary/20'
          : 'border-border bg-card',
      )}
    >
      <Button
        type="button"
        variant="ghost"
        size="xs"
        aria-label={`Play segment from ${startLabel}`}
        onClick={() => {
          onSeek(segment.start_seconds)
        }}
        className={cn(
          '-ml-2 shrink-0 self-start font-mono text-xs tabular-nums',
          isActive
            ? 'font-medium text-primary hover:bg-primary/10 hover:text-primary'
            : 'text-muted-foreground hover:text-foreground',
        )}
      >
        <PlayIcon weight="fill" data-icon="inline-start" aria-hidden="true" />
        {startLabel} – {endLabel}
      </Button>

      {isEditing ? (
        <form
          className="flex min-w-0 flex-1 flex-col gap-2"
          onSubmit={(event) => {
            void handleSubmit(event)
          }}
          noValidate
        >
          <Textarea
            aria-label={`Segment text at ${startLabel}`}
            aria-invalid={textError !== undefined ? true : undefined}
            rows={2}
            disabled={updateSegmentMutation.isPending}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.preventDefault()
                handleCancelEdit()
              } else if (
                event.key === 'Enter' &&
                (event.metaKey || event.ctrlKey)
              ) {
                event.preventDefault()
                void handleSubmit()
              }
            }}
            {...form.register('text')}
          />

          {textError !== undefined ? (
            <p className="text-xs text-destructive" role="alert">
              {textError}
            </p>
          ) : null}

          {updateSegmentMutation.isError ? (
            <InlineAlert
              variant="destructive"
              title="Could not save segment"
              description={getSaveErrorMessage(updateSegmentMutation.error)}
            />
          ) : null}

          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={handleCancelEdit}
              disabled={updateSegmentMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="xs"
              disabled={updateSegmentMutation.isPending}
            >
              {updateSegmentMutation.isPending ? 'Saving…' : 'Save'}
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex min-w-0 flex-1 items-start justify-between gap-2">
          <p className="text-sm leading-relaxed text-foreground">
            {segment.text}
          </p>
          <div className="flex shrink-0 items-center gap-1.5">
            {segment.is_edited ? (
              <Badge
                variant="outline"
                className="shrink-0 text-[10px] text-muted-foreground"
              >
                Edited
              </Badge>
            ) : null}
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label={`Edit segment at ${startLabel}`}
              onClick={handleStartEdit}
              className="text-muted-foreground opacity-80 transition-opacity group-hover:opacity-100 hover:text-foreground focus-visible:opacity-100"
            >
              <PencilSimpleIcon aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}
    </li>
  )
}
