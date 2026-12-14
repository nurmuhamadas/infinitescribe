import { describe, expect, it } from 'vitest'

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
})
