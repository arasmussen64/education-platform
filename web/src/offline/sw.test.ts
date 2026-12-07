// @vitest-environment node
// Runs public/sw.js, the file the browser itself fetches, against a
// pretend browser: a store, a network that can be switched off, and the
// events a real one sends.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { beforeEach, describe, expect, it } from 'vitest'

const SOURCE = readFileSync(
  fileURLToPath(new URL('../../public/sw.js', import.meta.url)),
  'utf-8',
)
const ORIGIN = 'https://app.example'

type Handler = (event: Record<string, unknown>) => void

function browser() {
  const stores = new Map<string, Map<string, Response>>()
  const handlers = new Map<string, Handler>()
  const network = new Map<string, () => Response>()
  const state = { online: true, fetched: [] as string[], claimed: false }

  const store = (name: string) => {
    let entries = stores.get(name)
    if (!entries) {
      entries = new Map()
      stores.set(name, entries)
    }
    const kept = entries
    const key = (request: string | Request) =>
      new URL(typeof request === 'string' ? request : request.url, ORIGIN).href
    return {
      match: async (request: string | Request) =>
        kept.get(key(request))?.clone(),
      put: async (request: string | Request, response: Response) => {
        kept.set(key(request), response)
      },
      delete: async (request: string | Request) => kept.delete(key(request)),
      keys: async () => [...kept.keys()].map((url) => new Request(url)),
    }
  }
  const scope = {
    location: new URL(ORIGIN),
    addEventListener: (type: string, handler: Handler) => {
      handlers.set(type, handler)
    },
    skipWaiting: async () => {},
    clients: {
      claim: async () => {
        state.claimed = true
      },
    },
  }
  const caches = {
    open: async (name: string) => store(name),
    keys: async () => [...stores.keys()],
    delete: async (name: string) => stores.delete(name),
  }
  const fetch = async (request: string | Request) => {
    const url = new URL(
      typeof request === 'string' ? request : request.url,
      ORIGIN,
    )
    state.fetched.push(url.pathname)
    if (!state.online) throw new TypeError('Failed to fetch')
    return network.get(url.pathname)?.() ?? new Response('', { status: 404 })
  }
  // The file's own top level: `self`, `caches` and `fetch` are its globals.
  new Function('self', 'caches', 'fetch', SOURCE)(scope, caches, fetch)

  /** Sends an event and waits for whatever the worker asked to wait for. */
  const send = async (type: string, fields: Record<string, unknown> = {}) => {
    let answer: Promise<Response> | undefined
    const waits: Promise<unknown>[] = []
    handlers.get(type)?.({
      ...fields,
      waitUntil: (work: Promise<unknown>) => waits.push(work),
      respondWith: (response: Promise<Response>) => {
        answer = response
      },
    })
    await Promise.all(waits)
    return answer
  }
  return {
    state,
    stores,
    serve: (path: string, body: string, status = 200) =>
      network.set(path, () => new Response(body, { status })),
    send,
    /** What the worker answers a request with; undefined if it stands aside. */
    get: (path: string, init: { mode?: string; method?: string } = {}) =>
      send('fetch', {
        request: {
          url: new URL(path, ORIGIN).href,
          method: init.method ?? 'GET',
          mode: init.mode ?? 'cors',
        },
      }),
    kept: () =>
      [...(stores.get('app-v1')?.keys() ?? [])].map(
        (url) => new URL(url).pathname,
      ),
  }
}

describe('the service worker', () => {
  let page: ReturnType<typeof browser>
  beforeEach(async () => {
    page = browser()
    page.serve('/topic/py.variables', '<html>new</html>')
    page.serve('/map', '<html>new</html>')
    page.serve('/', '<html>home</html>')
    page.serve('/assets/index-abc.js', 'app')
    await page.send('install')
    await page.send('activate')
  })

  it('takes charge of the page that registered it', () => {
    expect(page.state.claimed).toBe(true)
  })

  it('shows the newest page online, and the kept one offline, at any address', async () => {
    const online = await page.get('/topic/py.variables', { mode: 'navigate' })
    expect(await online?.text()).toBe('<html>new</html>')

    page.state.online = false
    const offline = await page.get('/map', { mode: 'navigate' })
    expect(await offline?.text()).toBe('<html>new</html>')
  })

  it('fails as the network does when offline with no page kept', async () => {
    page.state.online = false
    await expect(page.get('/map', { mode: 'navigate' })).rejects.toThrow()
  })

  it('keeps an app file the first time, then never asks the network for it', async () => {
    expect(await (await page.get('/assets/index-abc.js'))?.text()).toBe('app')
    page.state.online = false
    expect(await (await page.get('/assets/index-abc.js'))?.text()).toBe('app')
    expect(page.state.fetched).toEqual(['/assets/index-abc.js'])
  })

  it("doesn't keep an error under a file's name", async () => {
    const missing = await page.get('/assets/gone-xyz.js')
    expect(missing?.status).toBe(404)
    expect(page.kept()).toEqual([])
  })

  it('stands aside for other sites, for saving, and for files that may change', async () => {
    expect(await page.get('https://db.example/rest/v1/events')).toBeUndefined()
    expect(
      await page.get('/assets/index-abc.js', { method: 'POST' }),
    ).toBeUndefined()
    expect(await page.get('/favicon.svg')).toBeUndefined()
    expect(await page.get('/sw.js')).toBeUndefined()
  })

  it('keeps what the page loaded before it was in charge', async () => {
    await page.send('message', {
      data: {
        type: 'running',
        files: ['/assets/index-abc.js'],
        python: '/pyodide/v2/',
        fresh: true,
      },
    })
    // And the page itself, which also loaded before the worker could keep
    // it: a first visit is enough to open offline.
    expect(page.kept().sort()).toEqual(['/', '/assets/index-abc.js'])
    page.state.online = false
    const offline = await page.get('/map', { mode: 'navigate' })
    expect(await offline?.text()).toBe('<html>home</html>')
  })

  it("drops an older version's files and an older Python, and only those", async () => {
    for (const path of [
      '/assets/old-111.js',
      '/assets/index-abc.js',
      '/pyodide/v1/pyodide.asm.wasm',
      '/pyodide/v2/pyodide.asm.wasm',
      '/icons/icon-192.png',
    ]) {
      page.serve(path, path)
      await page.get(path)
    }
    const running = {
      type: 'running',
      files: ['/assets/index-abc.js'],
      python: '/pyodide/v2/',
    }
    // The same app version as last time: lazy files loaded on other pages
    // of it are still wanted.
    await page.send('message', { data: { ...running, fresh: false } })
    expect(page.kept()).toContain('/assets/old-111.js')
    expect(page.kept()).not.toContain('/pyodide/v1/pyodide.asm.wasm')

    await page.send('message', { data: { ...running, fresh: true } })
    expect(page.kept().sort()).toEqual([
      '/',
      '/assets/index-abc.js',
      '/icons/icon-192.png',
      '/pyodide/v2/pyodide.asm.wasm',
    ])
  })

  it('throws away the stores of an earlier worker', async () => {
    page.stores.set('app-v0', new Map())
    await page.send('activate')
    expect([...page.stores.keys()]).not.toContain('app-v0')
  })
})
