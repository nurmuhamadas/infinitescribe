import { httpClient } from '@/lib/http-client'

import type { ProjectListResponse } from '../types/project'

export async function fetchProjects(): Promise<ProjectListResponse> {
  return httpClient.get<ProjectListResponse>('/projects')
}
