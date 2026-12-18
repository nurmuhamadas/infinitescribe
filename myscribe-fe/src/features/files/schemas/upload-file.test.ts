import { describe, expect, it } from 'vitest'

import { MAX_UPLOAD_SIZE_BYTES } from '../utils/file-validation'
import { uploadFileSchema } from './upload-file'

describe('uploadFileSchema', () => {
  it('accepts a valid media file, language, and model', () => {
    const file = new File(['audio'], 'interview.mp3', { type: 'audio/mpeg' })
    const result = uploadFileSchema.safeParse({
      file,
      language: 'en',
      modelName: 'base',
    })

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data).toEqual({
        file,
        language: 'en',
        modelName: 'base',
      })
    }
  })

  it('rejects null file and null modelName', () => {
    const result = uploadFileSchema.safeParse({
      file: null,
      language: 'en',
      modelName: null,
    })

    expect(result.success).toBe(false)
    if (!result.success) {
      const paths = result.error.issues.map((issue) => issue.path[0])
      expect(paths).toContain('file')
      expect(paths).toContain('modelName')
    }
  })

  it('rejects unsupported file extensions', () => {
    const file = new File(['text'], 'notes.txt', { type: 'text/plain' })
    const result = uploadFileSchema.safeParse({
      file,
      language: 'id',
      modelName: 'small',
    })

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0]?.message).toMatch(
        /unsupported file format/i,
      )
    }
  })

  it('rejects files larger than 500 MB', () => {
    const file = new File(['x'], 'huge.mp4', { type: 'video/mp4' })
    Object.defineProperty(file, 'size', { value: MAX_UPLOAD_SIZE_BYTES + 1 })
    const result = uploadFileSchema.safeParse({
      file,
      language: 'en',
      modelName: 'tiny',
    })

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0]?.message).toMatch(/too large/i)
    }
  })
})
