import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider, SLOW_SIGN_IN_MS } from '../auth/AuthProvider.tsx'
import { fakeAuth, fakeUser } from '../test/fakeAuth.ts'
import { ServerNotice } from './ServerNotice.tsx'

afterEach(() => {
  vi.useRealTimers()
})

function renderNotice(
  auth: ReturnType<typeof fakeAuth>,
  reach: () => Promise<boolean>,
) {
  const reload = vi.fn()
  render(
    <AuthProvider auth={auth} reach={reach}>
      <ServerNotice reload={reload} />
    </AuthProvider>,
  )
  return { reload }
}

describe('ServerNotice', () => {
  it('says nothing when the server answers', async () => {
    const reach = vi.fn(async () => true)
    renderNotice(fakeAuth(), reach)
    await act(async () => {})
    expect(reach).toHaveBeenCalled()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it("doesn't ask at all for someone signed in", async () => {
    const reach = vi.fn(async () => false)
    renderNotice(fakeAuth(fakeUser()), reach)
    await act(async () => {})
    expect(reach).not.toHaveBeenCalled()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('says so when sign-in comes back empty and the server is silent', async () => {
    renderNotice(
      fakeAuth(),
      vi.fn(async () => false),
    )
    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Can't reach the server.",
    )
  })

  it('says so when sign-in never settles and the server is silent', async () => {
    vi.useFakeTimers()
    const auth = fakeAuth()
    // Like Supabase while it retries: no session reported yet.
    auth.onAuthStateChange.mockImplementation(() => ({
      data: { subscription: { unsubscribe: vi.fn() } },
    }))
    const reach = vi.fn(async () => false)
    renderNotice(auth, reach)
    expect(reach).not.toHaveBeenCalled()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(SLOW_SIGN_IN_MS)
    })
    expect(screen.getByRole('alert')).toHaveTextContent(
      "Can't reach the server.",
    )
  })

  it('"Try again" stays put while the server is silent, and reloads once it answers', async () => {
    const reach = vi.fn(async () => false)
    const { reload } = renderNotice(fakeAuth(), reach)
    const button = await screen.findByRole('button', { name: 'Try again' })

    await userEvent.click(button)
    expect(await screen.findByText(/Still no answer\./)).toBeInTheDocument()
    expect(reload).not.toHaveBeenCalled()

    reach.mockResolvedValue(true)
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(reload).toHaveBeenCalledOnce()
  })

  it('reloads by itself when the browser comes back online', async () => {
    const reach = vi.fn(async () => false)
    const { reload } = renderNotice(fakeAuth(), reach)
    await screen.findByRole('alert')
    // The notice starts listening for "online" in an effect, which React runs
    // a moment after the notice is drawn. findByRole can return in between, so
    // let that effect run first. Without this the event was sometimes sent
    // before anything was listening, and the test failed at random (it did on
    // CI, 2026-12-07).
    await act(async () => {})

    reach.mockResolvedValue(true)
    await act(async () => {
      window.dispatchEvent(new Event('online'))
    })
    // The reload follows the answer from the server, a moment later.
    await waitFor(() => expect(reload).toHaveBeenCalledOnce())
  })
})
