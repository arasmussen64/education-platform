/**
 * Starting Python early, but only where it helps.
 *
 * Python is about 13 MB to download the first time (the browser keeps it
 * after that). Loading it in the background while a learner reads means the
 * first Run doesn't wait. But most of that download was wasted on pages with
 * no code editor (Sign in, the map, the glossary, Account), and a learner
 * who has asked their browser to save data shouldn't be sent 13 MB they
 * never asked for.
 *
 * Nothing depends on this: an editor that needs Python starts it itself and
 * shows "Starting Python…" (CodeRunner). This only moves the wait earlier.
 */

/**
 * True for the pages that can show a code editor (routes.tsx): Today and a
 * session (practice and reviews of code), a topic, the placement test, and
 * the Playground.
 */
export function showsCodeEditor(pathname: string): boolean {
  // "/session/" and "/session" are the same page.
  const path = pathname.replace(/\/+$/, '') || '/'
  return (
    path === '/' ||
    path === '/session' ||
    path === '/placement' ||
    path === '/playground' ||
    path.startsWith('/topic/')
  )
}

/** The part of the browser this reads, so tests can pass their own. */
export type PreloadBrowser = {
  /** `navigator.connection`, where the browser has it (Chrome, Edge). */
  connection?: { saveData?: boolean }
}

/** True when the learner has asked their browser to use less data. */
export function savesData(browser: PreloadBrowser): boolean {
  return browser.connection?.saveData === true
}

/**
 * Gives back a function to call with each page's address as it opens. The
 * first time one can show a code editor, it calls `start`, once the browser
 * has a quiet moment; after that it does nothing, because Python is loading
 * or loaded. It never calls `start` for a learner who is saving data.
 */
export function pythonPreloader(
  start: () => void,
  // TypeScript's own description of the browser leaves `connection` out,
  // because Firefox and Safari don't have it.
  browser: PreloadBrowser = navigator as PreloadBrowser,
  whenIdle: (work: () => void) => void = runWhenIdle,
): (pathname: string) => void {
  let started = false
  return (pathname) => {
    if (started || savesData(browser) || !showsCodeEditor(pathname)) return
    started = true
    whenIdle(start)
  }
}

/** After the page has drawn, so loading Python never slows that down. */
function runWhenIdle(work: () => void): void {
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(work)
  } else {
    // Safari has no requestIdleCallback.
    setTimeout(work, 1000)
  }
}
