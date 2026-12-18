import { z } from 'zod'

import { TRANSCRIPTION_MODELS, type TranscriptionModel } from '../types/file'
import { validateMediaFile } from '../utils/file-validation'

export const uploadFileSchema = z.object({
  file: z
    .custom<File | null>((value) => value === null || value instanceof File)
    .refine((value): value is File => value !== null, {
      error: 'Please select an audio or video file.',
    })
    .superRefine((value, ctx) => {
      if (!(value instanceof File)) {
        return
      }
      const error = validateMediaFile(value)
      if (error !== null) {
        ctx.addIssue({
          code: 'custom',
          message: error,
        })
      }
    }),
  language: z.enum(['en', 'id']),
  modelName: z
    .enum(TRANSCRIPTION_MODELS)
    .nullable()
    .refine((value): value is TranscriptionModel => value !== null, {
      error: 'Please select an available Transcription Model.',
    }),
})

export type UploadFileFormValues = z.input<typeof uploadFileSchema>
export type UploadFileValidatedValues = z.output<typeof uploadFileSchema>
