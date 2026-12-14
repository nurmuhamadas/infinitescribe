import { appConfig } from '@/config/env'
import { httpClient } from '@/lib/http-client'

import type { HealthResponse } from '../types/health'

/**
 * Calls the unversioned liveness endpoint, which sits outside the API prefix.
 * The override keeps the request at the backend origin in both proxy and CORS
 * setups.
 */
export async function fetchHealth(): Promise<HealthResponse> {
  return httpClient.get<HealthResponse>('/health', {
    baseUrl: appConfig.apiOrigin,
  })
}
