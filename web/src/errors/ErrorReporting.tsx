import { useEffect } from 'react'
import { useAuth } from '../auth/useAuth.ts'
import type { ErrorReporter } from './errorReport.ts'
import { errorReporter } from './reporter.ts'

/**
 * Draws nothing. It tells the error reporter who's signed in, and listens
 * for the two kinds of error nothing else catches: an uncaught error, and a
 * promise that failed with nothing handling it. (The "Something went wrong"
 * page and Python's start report their own.) It sits inside <AuthProvider>
 * in main.tsx.
 */
export function ErrorReporting({
  reporter = errorReporter,
}: {
  /** Tests pass their own. */
  reporter?: ErrorReporter
}) {
  const auth = useAuth()
  const userId =
    auth.status === 'loading'
      ? undefined
      : auth.status === 'signed-in'
        ? auth.user.id
        : null

  useEffect(() => {
    reporter.setUser(userId)
  }, [reporter, userId])

  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      // event.error is the Error itself; some browsers give only the text.
      reporter.report(event.error ?? event.message, 'error')
    }
    const onRejection = (event: PromiseRejectionEvent) => {
      reporter.report(event.reason, 'rejection')
    }
    window.addEventListener('error', onError)
    window.addEventListener('unhandledrejection', onRejection)
    return () => {
      window.removeEventListener('error', onError)
      window.removeEventListener('unhandledrejection', onRejection)
    }
  }, [reporter])

  return null
}
