import type {
  ModelCapability,
  SystemCapabilities,
  TranscriptionModel,
} from '@/features/files'

export const DEFAULT_WHISPER_CACHE_DIR = '/home/user/.cache/huggingface/hub'
export const DEFAULT_STORAGE_DIR = '/var/lib/infinitescribe/storage'
export const DEFAULT_MAX_UPLOAD_SIZE_BYTES = 500 * 1024 * 1024

export const DEFAULT_MODEL_ESTIMATED_SIZES: Record<TranscriptionModel, number> =
  {
    tiny: 78_643_200,
    base: 147_849_216,
    small: 483_617_280,
    medium: 1_528_008_704,
    'large-v3': 3_087_400_960,
    'large-v3-turbo': 1_618_821_120,
  }

export const createModelCapabilityFixture = (
  name: TranscriptionModel,
  available: boolean,
  overrides: Partial<ModelCapability> = {},
): ModelCapability => ({
  name,
  available,
  estimated_size_bytes: DEFAULT_MODEL_ESTIMATED_SIZES[name],
  download_status: 'idle',
  downloaded_bytes: 0,
  total_bytes: null,
  progress_percent: 0,
  error_message: null,
  error_code: null,
  error_params: null,
  ...overrides,
})

export const createCapabilitiesFixture = (
  overrides: Partial<SystemCapabilities> = {},
): SystemCapabilities => ({
  whisper_cache_dir: DEFAULT_WHISPER_CACHE_DIR,
  models: [
    createModelCapabilityFixture('tiny', false),
    createModelCapabilityFixture('base', true),
    createModelCapabilityFixture('small', true),
    createModelCapabilityFixture('medium', false),
    createModelCapabilityFixture('large-v3', false),
    createModelCapabilityFixture('large-v3-turbo', false),
  ],
  compute_device: 'cpu',
  cuda_device_count: 0,
  compute_warning: null,
  compute_warning_code: null,
  compute_warning_params: null,
  storage_dir: DEFAULT_STORAGE_DIR,
  max_upload_size_bytes: DEFAULT_MAX_UPLOAD_SIZE_BYTES,
  ...overrides,
})
