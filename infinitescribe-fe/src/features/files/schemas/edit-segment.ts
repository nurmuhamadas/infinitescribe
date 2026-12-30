import { z } from 'zod'

import { i18n } from '@/lib/i18n'

export const editSegmentSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, { error: () => i18n.t('validation.segments.textRequired') }),
})

export type EditSegmentFormValues = z.input<typeof editSegmentSchema>
export type EditSegmentFormPayload = z.output<typeof editSegmentSchema>
