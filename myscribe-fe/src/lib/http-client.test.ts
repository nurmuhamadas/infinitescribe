import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiError, HttpClient } from './http-client'

describe('HttpClient', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('sends PATCH requests with a JSON body and parses the response', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ id: '1', name: 'Updated' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    const client = new HttpClient('/api/v1')

    const result = await client.patch<{ id: string; name: string }>(
      '/projects/1',
      { name: 'Updated' },
    )

    expect(result).toEqual({ id: '1', name: 'Updated' })
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/v1/projects/1',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ name: 'Updated' }),
      }),
    )
  })

  it('resolves void on 204 No Content for DELETE requests', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 204 }))
    const client = new HttpClient('/api/v1')

    await expect(client.delete('/projects/1')).resolves.toBeUndefined()
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/v1/projects/1',
      expect.objectContaining({ method: 'DELETE' }),
    )
  })

  it('throws ApiError on non-ok DELETE responses', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ detail: 'Project not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    const client = new HttpClient('/api/v1')

    await expect(client.delete('/projects/missing')).rejects.toThrow(ApiError)
  })
})
