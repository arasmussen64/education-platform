// Error reporting (the top-tier plan, item 7): when the app crashes in a
// learner's browser, a short report goes to the client_errors table, so the
// owner finds out. Before this, nobody did.
//
// What a report holds: the error's message, a trimmed stack (the list of
// functions that were running), the page's path, the app's build and the
// browser's name. What it never holds: the learner's code, their answers, the
// address's query string, or anything else about them beyond the user id the
// row belongs to.
//
// It is kept deliberately quiet:
// - signed-out visitors record nothing (as with events);
// - the same error is sent once a visit, and at most MAX_PER_VISIT in all,
//   so a crash that repeats can't flood the table;
// - a report that can't be saved is dropped, never retried, and reporting
//   switches off for the rest of the visit. The table may not even exist on
//   the live database yet; the app must work the same without it.

/** Where an error was caught. The database accepts exactly these. */
export type ErrorSource =
  /** An error nothing caught (the browser's "error" event). */
  | 'error'
  /** A promise that failed with nothing handling it. */
  | 'rejection'
  /** The "Something went wrong" page (pages/ErrorPage.tsx). */
  | 'route'
  /** The browser's Python failed to start (python/runner.ts). */
  | 'python'

/** One row of client_errors, as the browser sends it. */
export type ErrorReport = {
  user_id: string
  source: ErrorSource
  message: string
  stack: string | null
  path: string
  build: string
  user_agent: string | null
}

// The database's own limits (the client_errors migration). Cutting here
// means a long message is saved short instead of being refused.
export const MAX_MESSAGE_CHARS = 500
export const MAX_STACK_CHARS = 4000
export const MAX_PATH_CHARS = 300
export const MAX_USER_AGENT_CHARS = 400
/** A stack's first lines say where it broke; the rest is the framework. */
export const MAX_STACK_LINES = 12
/** At most this many reports from one visit (one load of the app). */
export const MAX_PER_VISIT = 10

/**
 * Browsers raise this when a page's layout is still settling. It is
 * harmless, common, and not something to fix, so it isn't reported.
 */
const NOISE = /^ResizeObserver loop/

/**
 * The text with every web address cut at its "?" or "#". A query string can
 * carry things that aren't ours to keep, such as a one-time sign-in code.
 */
export function withoutQueries(text: string): string {
  return text.replace(/(https?:\/\/[^\s?#)]+)[?#][^\s)]*/g, '$1')
}

/** An error's message and stack, whatever was thrown, trimmed to fit. */
export function describeError(error: unknown): {
  message: string
  stack: string | null
} {
  const raw =
    error instanceof Error
      ? `${error.name}: ${error.message}`
      : isRouteResponse(error)
        ? `${error.status} ${error.statusText}`
        : typeof error === 'string'
          ? error
          : // Something else was thrown. Its type is enough: its contents
            // could be anything, so they aren't sent.
            `A ${error === null ? 'null' : typeof error} was thrown`
  const message =
    withoutQueries(raw).trim().slice(0, MAX_MESSAGE_CHARS) || 'Unknown error'
  const rawStack = error instanceof Error ? error.stack : undefined
  const stack = rawStack
    ? withoutQueries(rawStack)
        .split('\n')
        .slice(0, MAX_STACK_LINES)
        .join('\n')
        .slice(0, MAX_STACK_CHARS)
    : null
  return { message, stack }
}

/** What React Router gives the error page when a page's loader answers 404. */
function isRouteResponse(
  error: unknown,
): error is { status: number; statusText: string } {
  return (
    typeof error === 'object' &&
    error !== null &&
    typeof (error as { status?: unknown }).status === 'number' &&
    typeof (error as { statusText?: unknown }).statusText === 'string'
  )
}

/** Saves one report. Resolves to false, or rejects, when it couldn't. */
export type SendErrorReport = (report: ErrorReport) => Promise<boolean>

export type ErrorReporter = {
  /**
   * Who's signed in: an id, null for signed out, undefined while that isn't
   * known yet. Errors caught before it's known wait; a signed-out visitor's
   * are thrown away.
   */
  setUser(userId: string | null | undefined): void
  /** Reports an error, if it's new this visit and there's room. Never throws. */
  report(error: unknown, source: ErrorSource): void
}

type Options = {
  send: SendErrorReport
  /** The git commit the app was built from. */
  build: string
  /** The page's path now, without its query string. */
  path: () => string
  userAgent: () => string
}

/** An error waiting for the sign-in state, without the user it belongs to. */
type Waiting = Omit<ErrorReport, 'user_id'>

export function createErrorReporter(options: Options): ErrorReporter {
  let userId: string | null | undefined
  /** Errors already seen this visit, so each is sent once. */
  const seen = new Set<string>()
  /** Reports sent, or waiting to be: together never more than the limit. */
  let counted = 0
  let waiting: Waiting[] = []
  /** True once a report couldn't be saved: nothing more is tried. */
  let off = false

  function deliver(report: ErrorReport) {
    const failed = () => {
      if (off) return
      off = true
      // One quiet line for whoever has the developer console open.
      console.debug('Error reports are off for this visit: one could not save.')
    }
    options.send(report).then((saved) => {
      if (!saved) failed()
    }, failed)
  }

  return {
    setUser(next) {
      userId = next
      if (next === undefined) return
      const held = waiting
      waiting = []
      // Signed out: record nothing.
      if (next === null) return
      for (const report of held) {
        if (!off) deliver({ user_id: next, ...report })
      }
    },

    report(error, source) {
      try {
        if (off || userId === null || counted >= MAX_PER_VISIT) return
        const { message, stack } = describeError(error)
        if (NOISE.test(message)) return
        const key = `${source}\n${message}`
        if (seen.has(key)) return
        seen.add(key)
        counted += 1
        const report: Waiting = {
          source,
          message,
          stack,
          path: options.path().slice(0, MAX_PATH_CHARS) || '/',
          build: options.build.slice(0, 100) || 'unknown',
          user_agent:
            options.userAgent().slice(0, MAX_USER_AGENT_CHARS) || null,
        }
        if (userId === undefined) waiting.push(report)
        else deliver({ user_id: userId, ...report })
      } catch {
        // Reporting an error must never cause one.
      }
    },
  }
}
