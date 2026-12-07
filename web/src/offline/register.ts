// Registers the service worker (public/sw.js), which keeps the app's files
// so it opens without a network, and tells it what this page is running.
import { PYODIDE_PATH } from '../python/constants.ts'

/** Where the last app version this device ran is remembered. */
export const BUILD_KEY = 'offline:build'

/** What the page tells the worker once it's in charge (sw.js, "running"). */
export type Running = {
  type: 'running'
  /** The files of the app this page has loaded, by address. */
  files: string[]
  /** Where this version's Python lives. */
  python: string
  /** Whether this app version is new to this device. */
  fresh: boolean
}

/**
 * The message for the worker. `loaded` is every address the page has
 * fetched; only this site's own app files are passed on.
 */
export function runningMessage(
  loaded: string[],
  origin: string,
  build: string,
  lastBuild: string | null,
): Running {
  const files = loaded
    .map((address) => new URL(address, origin))
    .filter(
      (url) => url.origin === origin && url.pathname.startsWith('/assets/'),
    )
    .map((url) => url.pathname)
  return {
    type: 'running',
    files: [...new Set(files)].sort(),
    python: PYODIDE_PATH,
    fresh: build !== lastBuild,
  }
}

/**
 * Starts the worker. Only in the built app: on the dev server files change
 * under the same address, which is exactly what the worker assumes never
 * happens. A browser without service workers just carries on online.
 */
export function registerOffline(build: string): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  const container = navigator.serviceWorker
  window.addEventListener('load', () => {
    void (async () => {
      try {
        await container.register('/sw.js')
        await container.ready
        await inCharge(container)
        let lastBuild: string | null = null
        try {
          lastBuild = localStorage.getItem(BUILD_KEY)
          localStorage.setItem(BUILD_KEY, build)
        } catch {
          // Storage switched off: treat every visit as the same version.
          lastBuild = build
        }
        const tell = (last: string | null) => {
          const loaded = performance
            .getEntriesByType('resource')
            .map((entry) => entry.name)
          container.controller?.postMessage(
            runningMessage(loaded, location.origin, build, last),
          )
        }
        tell(lastBuild)
        // Once more, for files that were still arriving when the worker
        // took charge (seen in a browser: a lesson's figure). Not `fresh`
        // this time: nothing is dropped twice.
        setTimeout(() => tell(build), CATCH_UP_MS)
      } catch {
        // No worker: the app works as before, online only.
      }
    })()
  })
}

/** How long after the worker takes charge the page reports again. */
const CATCH_UP_MS = 5000

/**
 * Waits until the worker answers for this page. On a first visit that's a
 * moment after it's registered; every file fetched from then on passes
 * through it, and every file before is in the browser's list of loads.
 */
function inCharge(container: ServiceWorkerContainer): Promise<void> {
  if (container.controller) return Promise.resolve()
  return new Promise((resolve) => {
    container.addEventListener('controllerchange', () => resolve(), {
      once: true,
    })
  })
}
