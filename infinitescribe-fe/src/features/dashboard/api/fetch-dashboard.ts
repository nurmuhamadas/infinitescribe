import { httpClient } from '@/lib/http-client'

import type { DashboardSummary } from '../types/dashboard'

export function fetchDashboard(): Promise<DashboardSummary> {
  return httpClient.get<DashboardSummary>('/dashboard')
}
