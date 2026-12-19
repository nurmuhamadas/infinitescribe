import { z } from 'zod'

export const EXPORT_FORMATS = ['txt', 'csv', 'srt'] as const

export type ExportFormat = (typeof EXPORT_FORMATS)[number]

export const exportFormatSchema = z.enum(EXPORT_FORMATS)

export const exportTranscriptSchema = z.object({
  formats: z.array(exportFormatSchema).min(1, 'Select at least one format.'),
  max_words: z
    .number({ error: 'Enter a valid number.' })
    .int('Max words must be a whole number.')
    .min(1, 'Max words must be at least 1.'),
  max_duration: z
    .number({ error: 'Enter a valid number.' })
    .positive('Max duration must be greater than 0.'),
  max_chars: z
    .number({ error: 'Enter a valid number.' })
    .int('Max characters must be a whole number.')
    .min(1, 'Max characters must be at least 1.'),
  sentence_aware: z.boolean(),
})

export type ExportTranscriptFormValues = z.input<typeof exportTranscriptSchema>
export type ExportTranscriptPayload = z.output<typeof exportTranscriptSchema>

export const DEFAULT_EXPORT_TRANSCRIPT_VALUES: ExportTranscriptFormValues = {
  formats: ['srt'],
  max_words: 8,
  max_duration: 10,
  max_chars: 80,
  sentence_aware: true,
}
