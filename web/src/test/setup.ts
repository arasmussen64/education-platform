// Runs before every test file.
import { cleanup, configure } from '@testing-library/react'
import { afterEach, vi } from 'vitest'
import { forgetHistory } from '../progress/historyCache.ts'

// Adds DOM checks like toBeInTheDocument() to Vitest's expect().
import '@testing-library/jest-dom/vitest'

// How long findBy… and waitFor keep looking. The library's own second is
// enough on a quiet machine, but with every test file running at once a
// page that reads its content can take longer, and a different test timed
// out on each full run (2026-12-07). A passing test doesn't wait: this is
// only how long a failing one takes to say so.
configure({ asyncUtilTimeout: 5000 })

// jsdom lays nothing out, so it has no scrollIntoView. This stand-in lets
// pages call it in tests, and tests spy on it.
if (typeof window !== 'undefined') {
  Element.prototype.scrollIntoView = function scrollIntoView() {}
}

// No track has been started over (ADR-0029), unless a test says otherwise.
// The progress and placement hooks read the resets from the server; this
// keeps every test that renders them off the network.
vi.mock('../resets/resets.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../resets/resets.ts')>()),
  fetchResets: vi.fn(async () => []),
}))

// Remove whatever a test rendered or saved (the event outbox lives in
// localStorage), so tests can't affect each other.
afterEach(() => {
  cleanup()
  // The history kept for every page (historyCache.ts) is one learner's.
  forgetHistory()
  // Only the browser-like test environment (jsdom) has localStorage; the
  // Pyodide tests run in plain Node.
  if (typeof window !== 'undefined') localStorage.clear()
})
