// The service worker: a small script the browser keeps and runs beside the
// app, even when the app's tab is closed or the network is gone. It sees
// every request the app makes to this site and may answer from a store of
// its own (a "cache"). That is what lets the app open offline.
//
// What it keeps:
//   - the page itself (index.html, the same file for every address);
//   - the app's own files under /assets/ and Python under /pyodide/. Their
//     names change whenever their contents do, so a kept copy is never out
//     of date and is used without asking the network;
//   - the icons.
// What it never touches: anything sent to another site (the database and
// sign-in are on Supabase), and anything that isn't a plain GET.
//
// Plain JavaScript on purpose: the browser fetches this exact file, so it
// isn't bundled. src/offline/sw.test.ts runs it against a pretend browser.

const CACHE = 'app-v1'
/** The page, kept under one address whatever address was asked for. */
const PAGE = '/'
/** Files whose address changes when they do: safe to keep for good. */
const KEPT_FOR_GOOD = ['/assets/', '/pyodide/', '/icons/']

self.addEventListener('install', (event) => {
  // Take over from an older worker straight away: what's kept is shared.
  event.waitUntil(self.skipWaiting())
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // Stores from an earlier version of this file.
      for (const name of await caches.keys()) {
        if (name !== CACHE) await caches.delete(name)
      }
      // Start answering for the page that registered us, not only the next.
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (request.mode === 'navigate') {
    event.respondWith(page(request))
  } else if (KEPT_FOR_GOOD.some((prefix) => url.pathname.startsWith(prefix))) {
    event.respondWith(keptFile(request))
  }
})

/** The page: the newest from the network; the kept one when there's none. */
async function page(request) {
  const cache = await caches.open(CACHE)
  try {
    const response = await fetch(request)
    if (response.ok) await cache.put(PAGE, response.clone())
    return response
  } catch (error) {
    const kept = await cache.match(PAGE)
    if (kept) return kept
    throw error
  }
}

/** A file kept for good: the kept copy, else the network's, then kept. */
async function keptFile(request) {
  const cache = await caches.open(CACHE)
  const kept = await cache.match(request.url)
  if (kept) return kept
  const response = await fetch(request)
  // Only whole, good answers: never an error page under a file's name.
  if (response.status === 200) await cache.put(request.url, response.clone())
  return response
}

// The app tells us what it's running (src/offline/register.ts): the files
// this page loaded before we were in charge, so they can be kept too, and
// which Python it uses. Files of the app from before its newest version,
// and any other Python, are dropped: nothing will ask for them again.
self.addEventListener('message', (event) => {
  const message = event.data
  if (!message || message.type !== 'running') return
  event.waitUntil(tidy(message))
})

async function tidy({ files, python, fresh }) {
  const cache = await caches.open(CACHE)
  const wanted = new Set(files.map((file) => new URL(file, self.location).href))
  for (const request of await cache.keys()) {
    const path = new URL(request.url).pathname
    const oldPython = path.startsWith('/pyodide/') && !path.startsWith(python)
    // `fresh`: the app is a version this store hasn't seen, so whatever
    // of /assets/ this page didn't load belongs to an older one.
    const oldApp =
      fresh && path.startsWith('/assets/') && !wanted.has(request.url)
    if (oldPython || oldApp) await cache.delete(request)
  }
  // The page itself: on a first visit it loaded before we could keep it.
  if (!(await cache.match(PAGE))) {
    try {
      const response = await fetch(PAGE)
      if (response.ok) await cache.put(PAGE, response)
    } catch {
      // Offline already: the next visit online keeps it.
    }
  }
  await Promise.all(
    [...wanted].map(async (file) => {
      if (await cache.match(file)) return
      try {
        const response = await fetch(file)
        if (response.status === 200) await cache.put(file, response)
      } catch {
        // Offline already: it will be kept the next time it's fetched.
      }
    }),
  )
}
