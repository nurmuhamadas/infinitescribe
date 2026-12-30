import { z } from 'zod'

import { i18n } from '@/lib/i18n'

export const EXPORT_FORMATS = ['txt', 'csv', 'srt'] as const

export type ExportFormat = (typeof EXPORT_FORMATS)[number]

export const exportFormatSchema = z.enum(EXPORT_FORMATS)

export const exportTranscriptSchema = z.object({
  formats: z.array(exportFormatSchema).min(1, {
    error: () => i18n.t('validation.export.formatRequired'),
  }),
  max_words: z
    .number({ error: () => i18n.t('validation.export.invalidNumber') })
    .int({ error: () => i18n.t('validation.export.maxWordsInt') })
    .min(1, { error: () => i18n.t('validation.export.maxWordsMin') }),
  max_duration: z
    .number({ error: () => i18n.t('validation.export.invalidNumber') })
    .positive({ error: () => i18n.t('validation.export.maxDurationPositive') }),
  max_chars: z
    .number({ error: () => i18n.t('validation.export.invalidNumber') })
    .int({ error: () => i18n.t('validation.export.maxCharsInt') })
    .min(1, { error: () => i18n.t('validation.export.maxCharsMin') }),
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
