import { z } from 'zod'

import { i18n } from '@/lib/i18n'

export const FOLDER_NAME_MAX_LENGTH = 60

export const folderNameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: () => i18n.t('validation.folders.nameRequired') })
    .max(FOLDER_NAME_MAX_LENGTH, {
      error: () =>
        i18n.t('validation.folders.nameMaxLength', {
          max: FOLDER_NAME_MAX_LENGTH,
        }),
    }),
})

export type FolderNameFormValues = z.input<typeof folderNameSchema>
export type FolderNameFormPayload = z.output<typeof folderNameSchema>

export const createFolderSchema = folderNameSchema
export type CreateFolderFormValues = FolderNameFormValues
export type CreateFolderFormPayload = FolderNameFormPayload
