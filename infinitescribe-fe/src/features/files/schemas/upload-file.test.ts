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

  it('accepts newly supported faster-whisper language codes including jw and yue with large-v3 models', () => {
    const file = new File(['audio'], 'clip.mp3', { type: 'audio/mpeg' })

    for (const [language, modelName] of [
      ['ja', 'base'],
      ['es', 'small'],
      ['jw', 'medium'],
      ['yue', 'large-v3'],
      ['yue', 'large-v3-turbo'],
    ] as const) {
      const result = uploadFileSchema.safeParse({ file, language, modelName })
      expect(result.success).toBe(true)
    }
  })

  it('rejects unknown or alias-only language codes', () => {
    const file = new File(['audio'], 'clip.mp3', { type: 'audio/mpeg' })

    for (const language of ['', 'xx', 'jv']) {
      const result = uploadFileSchema.safeParse({
        file,
        language,
        modelName: 'base',
      })
      expect(result.success).toBe(false)
    }
  })

  it('rejects Cantonese (yue) when paired with tiny, base, small, or medium', () => {
    const file = new File(['audio'], 'cantonese.mp3', { type: 'audio/mpeg' })

    for (const modelName of ['tiny', 'base', 'small', 'medium'] as const) {
      const result = uploadFileSchema.safeParse({
        file,
        language: 'yue',
        modelName,
      })
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.issues[0]?.path).toEqual(['language'])
        expect(result.error.issues[0]?.message).toMatch(
          /large-v3 or large-v3-turbo/i,
        )
      }
    }
  })
})
