import { useQuery } from '@tanstack/react-query'

import { fetchDashboard } from '../api/fetch-dashboard'

const dashboardQueryKey = ['dashboard'] as const

export function useDashboard() {
  return useQuery({
    queryKey: dashboardQueryKey,
    queryFn: fetchDashboard,
  })
}
