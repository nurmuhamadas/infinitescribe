import { z } from 'zod'

export const FOLDER_NAME_MAX_LENGTH = 60

export const createFolderSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Folder name is required.')
    .max(
      FOLDER_NAME_MAX_LENGTH,
      `Folder name must be ${String(FOLDER_NAME_MAX_LENGTH)} characters or fewer.`,
    ),
})

export type CreateFolderFormValues = z.input<typeof createFolderSchema>
export type CreateFolderFormPayload = z.output<typeof createFolderSchema>
