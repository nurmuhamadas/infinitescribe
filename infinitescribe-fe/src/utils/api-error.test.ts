import { describe, expect, it } from 'vitest'

import { ApiError } from '@/lib/http-client'
import { i18n } from '@/lib/i18n'

import { mapApiMutationError, resolveApiErrorMessage } from './api-error'

describe('api error localization', () => {
  it('translates known error_code with error_params in en and id', async () => {
    const body = {
      detail: 'Folders cannot be nested more than 3 levels deep',
      error_code: 'FOLDER_DEPTH_LIMIT',
      error_params: { max_depth: 3 },
    }

    expect(resolveApiErrorMessage(body)).toBe(
      'Folders cannot be nested more than 3 levels deep.',
    )

    await i18n.changeLanguage('id')

    expect(resolveApiErrorMessage(body)).toBe(
      'Folder tidak bisa bersarang lebih dari 3 tingkat.',
    )
  })

  it('formats numeric error_params and localizes status params per active locale', async () => {
    const sizeBody = {
      detail: 'File exceeds the maximum allowed size of 1048576 bytes',
      error_code: 'FILE_TOO_LARGE',
      error_params: { max_size_bytes: 1048576 },
    }
    const statusBody = {
      detail: 'Only failed files can be retried (current status: completed)',
      error_code: 'FILE_NOT_FAILED',
      error_params: { status: 'completed' },
    }

    expect(resolveApiErrorMessage(sizeBody)).toBe(
      'File exceeds the maximum allowed size of 1,048,576 bytes.',
    )
    expect(resolveApiErrorMessage(statusBody)).toBe(
      'Only failed files can be retried (current status: Completed).',
    )

    await i18n.changeLanguage('id')

    expect(resolveApiErrorMessage(sizeBody)).toBe(
      'Ukuran File melebihi batas maksimum 1.048.576 byte.',
    )
    expect(resolveApiErrorMessage(statusBody)).toBe(
      'Hanya File yang gagal yang bisa dicoba ulang (status saat ini: Selesai).',
    )
  })

  it('falls back to detail when error_code is unknown or missing', async () => {
    await i18n.changeLanguage('id')

    expect(
      resolveApiErrorMessage({
        detail: 'Some future backend message',
        error_code: 'UNKNOWN_FUTURE_CODE',
      }),
    ).toBe('Some future backend message')

    expect(
      resolveApiErrorMessage({
        detail: 'Legacy message without code',
      }),
    ).toBe('Legacy message without code')
  })

  it('returns null when neither a known code nor non-empty detail is present', () => {
    expect(resolveApiErrorMessage({ error_code: 'UNKNOWN_CODE' })).toBeNull()
    expect(resolveApiErrorMessage({ detail: '   ' })).toBeNull()
    expect(resolveApiErrorMessage(null)).toBeNull()
  })

  it('localizes server and network fallback messages dynamically', async () => {
    const serverError = new ApiError(
      new Response(null, { status: 500, statusText: 'Internal Server Error' }),
      { detail: 'Internal error' },
    )
    const networkError = new TypeError('Failed to fetch')

    expect(mapApiMutationError(serverError, () => 'client')).toBe(
      'Something went wrong on our end. Try again in a moment.',
    )
    expect(mapApiMutationError(networkError, () => 'client')).toBe(
      'Unable to reach the server. Check your connection and try again.',
    )

    await i18n.changeLanguage('id')

    expect(mapApiMutationError(serverError, () => 'client')).toBe(
      'Terjadi masalah di sisi kami. Coba lagi sebentar lagi.',
    )
    expect(mapApiMutationError(networkError, () => 'client')).toBe(
      'Tidak dapat menjangkau server. Periksa koneksimu dan coba lagi.',
    )
  })
})
