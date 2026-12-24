import type { SystemCapabilities } from '@/features/files'

export const DEFAULT_WHISPER_CACHE_DIR = '/home/user/.cache/huggingface/hub'
export const DEFAULT_STORAGE_DIR = '/var/lib/infinitescribe/storage'
export const DEFAULT_MAX_UPLOAD_SIZE_BYTES = 500 * 1024 * 1024

export const createCapabilitiesFixture = (
  overrides: Partial<SystemCapabilities> = {},
): SystemCapabilities => ({
  ffmpeg_available: true,
  whisper_cache_dir: DEFAULT_WHISPER_CACHE_DIR,
  models: [
    { name: 'tiny', available: false },
    { name: 'base', available: true },
    { name: 'small', available: true },
    { name: 'medium', available: false },
    { name: 'large-v3', available: false },
    { name: 'large-v3-turbo', available: false },
  ],
  compute_device: 'cpu',
  cuda_device_count: 0,
  compute_warning: null,
  storage_dir: DEFAULT_STORAGE_DIR,
  max_upload_size_bytes: DEFAULT_MAX_UPLOAD_SIZE_BYTES,
  ...overrides,
})
