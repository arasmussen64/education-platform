import { supabaseSettings } from './config.ts'

/** How long to wait for the server before calling it unreachable. */
const TIMEOUT_MS = 8000

/**
 * Can this browser reach the server at all?
 *
 * It asks the sign-in service's health address, the smallest request there
 * is. Any answer counts as reachable, even a refusal: the question is only
 * whether something answers. No answer means the learner is offline, or the
 * server is gone: a free Supabase project is paused after about a week
 * without use, and its address then stops existing (docs/setup.md).
 */
export async function canReachServer(
  fetcher: typeof fetch = fetch,
): Promise<boolean> {
  const { url, publishableKey } = supabaseSettings()
  try {
    await fetcher(`${url}/auth/v1/health`, {
      headers: { apikey: publishableKey },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    return true
  } catch {
    return false
  }
}
