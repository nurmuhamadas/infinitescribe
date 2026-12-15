import { httpClient } from '@/lib/http-client'

import type { CreateProjectPayload } from '../schemas/create-project'
import type { Project } from '../types/project'

export interface UpdateProjectVariables {
  projectId: string
  payload: Partial<CreateProjectPayload>
}

export async function updateProject({
  projectId,
  payload,
}: UpdateProjectVariables): Promise<Project> {
  return httpClient.patch<Project>(`/projects/${projectId}`, payload)
}
