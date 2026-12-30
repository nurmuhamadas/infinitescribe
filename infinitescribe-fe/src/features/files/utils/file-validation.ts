import { i18n } from '@/lib/i18n'

export const SUPPORTED_MEDIA_EXTENSIONS = [
  'mp3',
  'wav',
  'm4a',
  'ogg',
  'flac',
  'aac',
  'webm',
  'mp4',
  'mov',
  'mkv',
] as const

const SUPPORTED_EXTENSION_SET = new Set<string>(SUPPORTED_MEDIA_EXTENSIONS)

export const SUPPORTED_MEDIA_ACCEPT = SUPPORTED_MEDIA_EXTENSIONS.map(
  (ext) => `.${ext}`,
).join(',')

export const MAX_UPLOAD_SIZE_BYTES = 500 * 1024 * 1024 // 500 MB

export function validateMediaFile(file: File): string | null {
  const name = file.name.trim()
  const dotIndex = name.lastIndexOf('.')
  const extension = dotIndex > 0 ? name.slice(dotIndex + 1).toLowerCase() : ''

  if (!SUPPORTED_EXTENSION_SET.has(extension)) {
    return i18n.t('validation.files.unsupportedFormat', {
      formats: SUPPORTED_MEDIA_EXTENSIONS.join(', '),
    })
  }

  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    return i18n.t('validation.files.tooLarge')
  }

  return null
}
