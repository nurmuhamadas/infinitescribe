import { describe, expect, it } from 'vitest'

import { i18n } from '@/lib/i18n'

import { folderNameSchema } from './create-folder'
import { createProjectSchema } from './create-project'

describe('createProjectSchema', () => {
  it('trims name and description', () => {
    const result = createProjectSchema.parse({
      name: '  Alpha \n',
      description: '\tFirst project  ',
    })

    expect(result).toEqual({
      name: 'Alpha',
      description: 'First project',
    })
  })

  it('accepts name length boundaries (1 and 60 characters)', () => {
    expect(createProjectSchema.parse({ name: 'A' }).name).toBe('A')
    expect(createProjectSchema.parse({ name: 'a'.repeat(60) }).name).toBe(
      'a'.repeat(60),
    )
    expect(
      createProjectSchema.parse({ name: `  ${'a'.repeat(60)}  ` }).name,
    ).toBe('a'.repeat(60))
  })

  it.each(['', ' ', '\t\n', 'a'.repeat(61)])(
    'rejects invalid name %j',
    (name) => {
      expect(() => createProjectSchema.parse({ name })).toThrow()
    },
  )

  it.each([undefined, null, '', '   \t\n '])(
    'turns empty or missing description %j into null',
    (description) => {
      const result = createProjectSchema.parse({
        name: 'Alpha',
        description,
      })

      expect(result.description).toBeNull()
    },
  )

  it('accepts description length boundaries up to 200 characters', () => {
    const maxDescription = 'b'.repeat(200)
    expect(
      createProjectSchema.parse({
        name: 'Alpha',
        description: maxDescription,
      }).description,
    ).toBe(maxDescription)
    expect(
      createProjectSchema.parse({
        name: 'Alpha',
        description: `  ${maxDescription}  `,
      }).description,
    ).toBe(maxDescription)
  })

  it('rejects descriptions longer than 200 characters', () => {
    expect(() =>
      createProjectSchema.parse({
        name: 'Alpha',
        description: 'b'.repeat(201),
      }),
    ).toThrow()
  })

  it('resolves validation messages dynamically when Display Language switches', async () => {
    const enProjectResult = createProjectSchema.safeParse({ name: '   ' })
    expect(enProjectResult.success).toBe(false)
    expect(enProjectResult.error?.issues[0]?.message).toBe(
      'Project name is required.',
    )

    const enFolderResult = folderNameSchema.safeParse({ name: 'a'.repeat(61) })
    expect(enFolderResult.success).toBe(false)
    expect(enFolderResult.error?.issues[0]?.message).toBe(
      'Folder name must be 60 characters or fewer.',
    )

    await i18n.changeLanguage('id')

    const idProjectResult = createProjectSchema.safeParse({ name: '   ' })
    expect(idProjectResult.success).toBe(false)
    expect(idProjectResult.error?.issues[0]?.message).toBe(
      'Nama Proyek wajib diisi.',
    )

    const idFolderResult = folderNameSchema.safeParse({ name: 'a'.repeat(61) })
    expect(idFolderResult.success).toBe(false)
    expect(idFolderResult.error?.issues[0]?.message).toBe(
      'Nama Folder maksimal 60 karakter.',
    )
  })
})
