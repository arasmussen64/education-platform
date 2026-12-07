import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { getSupabase } from '../supabase/client.ts'
import { canReachServer } from '../supabase/reach.ts'
import {
  type AuthClient,
  AuthContext,
  type AuthState,
  type AuthValue,
} from './authContext.ts'

type Props = {
  children: ReactNode
  /** Tests pass a fake; the app uses the real Supabase client. */
  auth?: AuthClient
  /**
   * Asks whether the server answers. With a fake `auth` there's no server,
   * so the default is "yes"; the app asks the real one.
   */
  reach?: () => Promise<boolean>
}

/**
 * How long sign-in may stay "loading" before the server is asked whether
 * it's there. Sign-in normally settles in well under a second.
 */
export const SLOW_SIGN_IN_MS = 5000

async function alwaysReachable() {
  return true
}

/** Keeps track of who's signed in and shares it with the whole app. */
export function AuthProvider({ children, auth, reach }: Props) {
  const client = auth ?? getSupabase().auth
  const ask = reach ?? (auth ? alwaysReachable : canReachServer)
  const [state, setState] = useState<AuthState>({ status: 'loading' })
  const [unreachable, setUnreachable] = useState(false)

  useEffect(() => {
    // Supabase reports the current session straight away, then every change
    // (signing in, signing out, a session expiring).
    const { data } = client.onAuthStateChange((_event, session) => {
      setState(
        session
          ? { status: 'signed-in', user: session.user }
          : { status: 'signed-out' },
      )
    })
    return () => data.subscription.unsubscribe()
  }, [client])

  const checkServer = useCallback(async () => {
    const answered = await ask()
    setUnreachable(!answered)
    return answered
  }, [ask])

  // When the server can't be reached, Supabase doesn't say so: sign-in sits
  // at "loading" while it retries, then reports nobody signed in (the saved
  // session is still on this device). Both look like an empty or signed-out
  // page, so ask the server directly and let the page say what's wrong.
  const status = state.status
  useEffect(() => {
    if (status === 'signed-in') return
    let active = true
    const check = () => {
      ask().then(
        (answered) => {
          if (active) setUnreachable(!answered)
        },
        () => {},
      )
    }
    if (status === 'signed-out') {
      check()
      return () => {
        active = false
      }
    }
    const timer = setTimeout(check, SLOW_SIGN_IN_MS)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [status, ask])

  const value = useMemo<AuthValue>(
    () => ({
      ...state,
      // Someone signed in has just heard from the server.
      unreachable: unreachable && state.status !== 'signed-in',
      checkServer,
      async signInWithGitHub() {
        const { error } = await client.signInWithOAuth({
          provider: 'github',
          options: { redirectTo: `${window.location.origin}/` },
        })
        if (error) throw error
      },
      async sendSignInLink(email: string) {
        const { error } = await client.signInWithOtp({
          email,
          options: { emailRedirectTo: `${window.location.origin}/` },
        })
        if (error) throw error
      },
      async signOut() {
        const { error } = await client.signOut()
        if (error) throw error
      },
    }),
    [client, state, unreachable, checkServer],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
