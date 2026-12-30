import { z } from 'zod'

import { i18n } from '@/lib/i18n'

export const PROJECT_NAME_MAX_LENGTH = 60
export const PROJECT_DESCRIPTION_MAX_LENGTH = 200

export const createProjectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: () => i18n.t('validation.projects.nameRequired') })
    .max(PROJECT_NAME_MAX_LENGTH, {
      error: () =>
        i18n.t('validation.projects.nameMaxLength', {
          max: PROJECT_NAME_MAX_LENGTH,
        }),
    }),
  description: z
    .string()
    .trim()
    .max(PROJECT_DESCRIPTION_MAX_LENGTH, {
      error: () =>
        i18n.t('validation.projects.descriptionMaxLength', {
          max: PROJECT_DESCRIPTION_MAX_LENGTH,
        }),
    })
    .nullable()
    .optional()
    .transform((value) => (value === undefined || value === '' ? null : value)),
})

export type CreateProjectFormValues = z.input<typeof createProjectSchema>
export type CreateProjectPayload = z.output<typeof createProjectSchema>
