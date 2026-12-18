import { useQuery } from '@tanstack/react-query'

import { fetchSystemCapabilities } from '../api/fetch-system-capabilities'

export const systemCapabilitiesQueryKey = ['system-capabilities'] as const

export function useSystemCapabilities(enabled = true) {
  return useQuery({
    queryKey: systemCapabilitiesQueryKey,
    queryFn: fetchSystemCapabilities,
    enabled,
  })
}
