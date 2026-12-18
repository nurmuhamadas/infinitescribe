import { z } from 'zod'

export const FILE_NAME_MAX_LENGTH = 255

export const renameFileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'File name is required.')
    .max(
      FILE_NAME_MAX_LENGTH,
      `File name must be ${String(FILE_NAME_MAX_LENGTH)} characters or fewer.`,
    ),
})

export type RenameFileFormValues = z.input<typeof renameFileSchema>
export type RenameFileFormPayload = z.output<typeof renameFileSchema>
