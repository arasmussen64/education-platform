import { describe, expect, it, vi } from 'vitest'
import { canReachServer } from './reach.ts'

describe('canReachServer', () => {
  it('counts any answer as reachable, even a refusal', async () => {
    const fetcher = vi.fn(async () => new Response('', { status: 401 }))
    expect(await canReachServer(fetcher)).toBe(true)
    expect(fetcher).toHaveBeenCalledWith(
      expect.stringMatching(/\/auth\/v1\/health$/),
      expect.objectContaining({ headers: { apikey: expect.any(String) } }),
    )
  })

  it("says no when nothing answers (offline, or the server's address is gone)", async () => {
    const fetcher = vi.fn(async () => {
      throw new TypeError('Failed to fetch')
    })
    expect(await canReachServer(fetcher)).toBe(false)
  })
})
