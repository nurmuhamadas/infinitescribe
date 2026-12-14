import { describe, expect, it } from 'vitest'

import { describeRouteError } from '@/utils/route-error'

describe('describeRouteError', () => {
  it('returns the message of an Error', () => {
    expect(describeRouteError(new Error('boom'))).toBe('boom')
  })

  it('falls back to a generic message for unknown values', () => {
    expect(describeRouteError('not an error')).toBe(
      'An unexpected error occurred.',
    )
  })
})
