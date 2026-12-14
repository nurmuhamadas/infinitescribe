import { useQuery } from '@tanstack/react-query'

import { fetchHealth } from '../api/fetch-health'

const healthQueryKey = ['health'] as const

export function useHealth() {
  return useQuery({
    queryKey: healthQueryKey,
    queryFn: fetchHealth,
    refetchInterval: 5_000,
    retry: false,
  })
}
