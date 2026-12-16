import { z } from 'zod'

export const FOLDER_NAME_MAX_LENGTH = 60

export const folderNameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Folder name is required.')
    .max(
      FOLDER_NAME_MAX_LENGTH,
      `Folder name must be ${String(FOLDER_NAME_MAX_LENGTH)} characters or fewer.`,
    ),
})

export type FolderNameFormValues = z.input<typeof folderNameSchema>
export type FolderNameFormPayload = z.output<typeof folderNameSchema>

export const createFolderSchema = folderNameSchema
export type CreateFolderFormValues = FolderNameFormValues
export type CreateFolderFormPayload = FolderNameFormPayload
