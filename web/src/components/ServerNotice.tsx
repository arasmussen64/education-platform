import { useEffect, useState } from 'react'
import { useAuth } from '../auth/useAuth.ts'

type Props = {
  /** Loads the page again, which restores a saved sign-in. Tests pass a spy. */
  reload?: () => void
}

/**
 * Says so when the server can't be reached, under the header on every page.
 *
 * Without it the app looks broken in a way that explains nothing: Today is
 * empty and the header offers "Sign in", which then fails (found on
 * 2026-12-06, when the free database had been paused for being unused).
 *
 * "Try again" asks the server once more. When it answers, the page loads
 * again, because the saved sign-in is only picked up when the app starts.
 * The browser's own "back online" event does the same without a click.
 */
export function ServerNotice({
  reload = () => window.location.reload(),
}: Props) {
  const { unreachable, checkServer } = useAuth()
  const [asking, setAsking] = useState(false)
  const [askedAgain, setAskedAgain] = useState(false)

  async function tryAgain() {
    setAsking(true)
    const answered = await checkServer()
    setAsking(false)
    setAskedAgain(true)
    if (answered) reload()
  }

  useEffect(() => {
    if (!unreachable) return
    const onOnline = () => {
      void checkServer().then((answered) => {
        if (answered) reload()
      })
    }
    window.addEventListener('online', onOnline)
    return () => window.removeEventListener('online', onOnline)
  }, [unreachable, checkServer, reload])

  if (!unreachable) return null
  return (
    <div
      role="alert"
      className="border-b border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100"
    >
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 text-sm">
        <p>
          <strong>Can't reach the server.</strong> You can read lessons, but you
          can't sign in and your progress can't load until it answers. Work
          you've already done is safe. Check your connection, then try again.
          {askedAgain && !asking && ' Still no answer.'}
        </p>
        <button
          type="button"
          onClick={() => void tryAgain()}
          disabled={asking}
          className="rounded-md border border-amber-400 px-3 py-1 font-medium hover:bg-amber-100 disabled:opacity-60 dark:border-amber-700 dark:hover:bg-amber-900"
        >
          {asking ? 'Trying…' : 'Try again'}
        </button>
      </div>
    </div>
  )
}
