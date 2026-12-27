import type { ProjectFile } from '@/features/files'
import type { Folder, Project } from '@/features/projects'

export const DEFAULT_PROJECT_ID = '0195a1b2-c3d4-7000-8000-000000000001'

export const createProjectFixture = (
  overrides: Partial<Project> = {},
): Project => ({
  id: DEFAULT_PROJECT_ID,
  name: 'Podcast Season 1',
  description: 'Weekly interviews and transcripts.',
  folder_count: 0,
  file_count: 0,
  created_at: '2026-12-14T10:00:00Z',
  updated_at: '2026-12-15T12:30:00Z',
  ...overrides,
})

export const createFolderFixture = (
  overrides: Partial<Folder> = {},
): Folder => ({
  id: '0195a1b2-c3d4-7000-8000-100000000001',
  project_id: DEFAULT_PROJECT_ID,
  parent_id: null,
  name: 'Season 1',
  created_at: '2026-12-15T10:00:00Z',
  updated_at: '2026-12-15T10:00:00Z',
  ...overrides,
})

export const createFileFixture = (
  overrides: Partial<ProjectFile> = {},
): ProjectFile => ({
  id: 'file-1',
  project_id: DEFAULT_PROJECT_ID,
  folder_id: null,
  name: 'episode-1.mp3',
  original_filename: 'episode-1.mp3',
  mime_type: 'audio/mpeg',
  size_bytes: 1_048_576,
  duration_seconds: 120,
  language: 'en',
  model_name: 'base',
  status: 'completed',
  progress_percent: 100,
  error_message: null,
  created_at: '2026-12-15T10:00:00Z',
  updated_at: '2026-12-15T10:00:00Z',
  ...overrides,
})
