import { QueryClient } from '@tanstack/react-query'

import { ApiError } from '@/lib/http-client'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        if (error instanceof ApiError && error.status === 404) {
          return false
        }
        return failureCount < 3
      },
    },
  },
})
