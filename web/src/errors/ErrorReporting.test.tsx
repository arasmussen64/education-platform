import { render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../auth/AuthProvider.tsx'
import { fakeAuth, fakeUser } from '../test/fakeAuth.ts'
import { ErrorReporting } from './ErrorReporting.tsx'
import type { ErrorReporter } from './errorReport.ts'

function renderReporting(signedIn: boolean) {
  const reporter: ErrorReporter = { setUser: vi.fn(), report: vi.fn() }
  const user = fakeUser()
  const view = render(
    <AuthProvider auth={fakeAuth(signedIn ? user : null)}>
      <ErrorReporting reporter={reporter} />
    </AuthProvider>,
  )
  return { reporter, user, ...view }
}

describe('<ErrorReporting>', () => {
  it('tells the reporter who is signed in', () => {
    const { reporter, user } = renderReporting(true)
    expect(reporter.setUser).toHaveBeenLastCalledWith(user.id)
  })

  it('tells the reporter when nobody is', () => {
    const { reporter } = renderReporting(false)
    expect(reporter.setUser).toHaveBeenLastCalledWith(null)
  })

  it('reports an uncaught error and a promise nobody handled', () => {
    const { reporter } = renderReporting(true)
    const error = new Error('boom')
    window.dispatchEvent(new ErrorEvent('error', { error, message: 'boom' }))
    expect(reporter.report).toHaveBeenCalledWith(error, 'error')

    // jsdom has no PromiseRejectionEvent, so a plain event carries the reason.
    const reason = new Error('nobody caught this')
    window.dispatchEvent(
      Object.assign(new Event('unhandledrejection'), { reason }),
    )
    expect(reporter.report).toHaveBeenCalledWith(reason, 'rejection')
  })

  it('stops listening when it leaves the page', () => {
    const { reporter, unmount } = renderReporting(true)
    unmount()
    window.dispatchEvent(new ErrorEvent('error', { message: 'late' }))
    expect(reporter.report).not.toHaveBeenCalled()
  })
})
