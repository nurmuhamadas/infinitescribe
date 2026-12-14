import { z } from 'zod'

export const PROJECT_NAME_MAX_LENGTH = 60
export const PROJECT_DESCRIPTION_MAX_LENGTH = 200

export const createProjectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Project name is required.')
    .max(
      PROJECT_NAME_MAX_LENGTH,
      `Project name must be ${String(PROJECT_NAME_MAX_LENGTH)} characters or fewer.`,
    ),
  description: z
    .string()
    .trim()
    .max(
      PROJECT_DESCRIPTION_MAX_LENGTH,
      `Description must be ${String(PROJECT_DESCRIPTION_MAX_LENGTH)} characters or fewer.`,
    )
    .nullable()
    .optional()
    .transform((value) => (value === undefined || value === '' ? null : value)),
})

export type CreateProjectFormValues = z.input<typeof createProjectSchema>
export type CreateProjectPayload = z.output<typeof createProjectSchema>
