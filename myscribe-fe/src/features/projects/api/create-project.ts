import { httpClient } from '@/lib/http-client'

import type { CreateProjectPayload } from '../schemas/create-project'
import type { Project } from '../types/project'

export async function createProject(
  payload: CreateProjectPayload,
): Promise<Project> {
  return httpClient.post<Project>('/projects', payload)
}
