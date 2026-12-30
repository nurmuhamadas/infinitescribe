import { z } from 'zod'

import { i18n } from '@/lib/i18n'

export const FILE_NAME_MAX_LENGTH = 255

export const renameFileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: () => i18n.t('validation.files.nameRequired') })
    .max(FILE_NAME_MAX_LENGTH, {
      error: () =>
        i18n.t('validation.files.nameMaxLength', { max: FILE_NAME_MAX_LENGTH }),
    }),
})

export type RenameFileFormValues = z.input<typeof renameFileSchema>
export type RenameFileFormPayload = z.output<typeof renameFileSchema>
