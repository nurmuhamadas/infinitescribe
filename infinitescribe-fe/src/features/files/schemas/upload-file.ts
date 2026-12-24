import { z } from 'zod'

import { TRANSCRIPTION_MODELS, type TranscriptionModel } from '../types/file'
import { FILE_LANGUAGE_CODES, getLanguageModelError } from '../types/languages'
import { validateMediaFile } from '../utils/file-validation'

export const uploadFileSchema = z
  .object({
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
    language: z.enum(FILE_LANGUAGE_CODES),
    modelName: z
      .enum(TRANSCRIPTION_MODELS)
      .nullable()
      .refine((value): value is TranscriptionModel => value !== null, {
        error: 'Please select an available Transcription Model.',
      }),
  })
  .superRefine((values, ctx) => {
    const compatibilityError = getLanguageModelError(
      values.language,
      values.modelName,
    )
    if (compatibilityError !== null) {
      ctx.addIssue({
        code: 'custom',
        path: ['language'],
        message: compatibilityError,
      })
    }
  })

export type UploadFileFormValues = z.input<typeof uploadFileSchema>
export type UploadFileValidatedValues = z.output<typeof uploadFileSchema>
