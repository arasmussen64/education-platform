import { getSupabase } from '../supabase/client.ts'
import {
  createErrorReporter,
  type ErrorSource,
  type SendErrorReport,
} from './errorReport.ts'

/**
 * Adds one row to client_errors. Row-level security lets a signed-in
 * learner add rows of their own and read none. If the table isn't there
 * (its migration hasn't reached the live database), this says false, and
 * the reporter goes quiet for the rest of the visit.
 */
const sendToSupabase: SendErrorReport = async (report) => {
  const { error } = await getSupabase().from('client_errors').insert(report)
  return !error
}

/** The app's one error reporter. ErrorReporting.tsx tells it who's signed in. */
export const errorReporter = createErrorReporter({
  send: sendToSupabase,
  build: __CONTENT_BUILD__,
  // The path only: never the query string or the part after "#".
  path: () => window.location.pathname,
  userAgent: () => navigator.userAgent,
})

/** Reports an error the app caught somewhere. Never throws. */
export function reportError(error: unknown, source: ErrorSource): void {
  errorReporter.report(error, source)
}
