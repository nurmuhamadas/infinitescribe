import { httpClient } from '@/lib/http-client'

import type { Project } from '../types/project'

export async function fetchProject(projectId: string): Promise<Project> {
  return httpClient.get<Project>(`/projects/${projectId}`)
}
