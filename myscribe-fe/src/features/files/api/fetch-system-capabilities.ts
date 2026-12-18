import { httpClient } from '@/lib/http-client'

import type { SystemCapabilities } from '../types/file'

export function fetchSystemCapabilities(): Promise<SystemCapabilities> {
  return httpClient.get<SystemCapabilities>('/system/capabilities')
}
