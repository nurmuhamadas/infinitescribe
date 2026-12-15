import { httpClient } from '@/lib/http-client'

import type { ProjectListResponse, ProjectSort } from '../types/project'

export interface FetchProjectsParams {
  q?: string | undefined
  sort?: ProjectSort | undefined
  cursor?: string | null | undefined
}

export async function fetchProjects(
  params: FetchProjectsParams = {},
): Promise<ProjectListResponse> {
  const trimmedQuery = params.q?.trim()
  return httpClient.get<ProjectListResponse>('/projects', {
    searchParams: {
      q:
        trimmedQuery !== undefined && trimmedQuery !== ''
          ? trimmedQuery
          : undefined,
      sort: params.sort,
      cursor: params.cursor ?? undefined,
    },
  })
}
