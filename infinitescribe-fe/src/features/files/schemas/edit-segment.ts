import { z } from 'zod'

export const editSegmentSchema = z.object({
  text: z.string().trim().min(1, 'Segment text cannot be empty.'),
})

export type EditSegmentFormValues = z.input<typeof editSegmentSchema>
export type EditSegmentFormPayload = z.output<typeof editSegmentSchema>
