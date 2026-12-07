// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { PYODIDE_PATH, PYODIDE_VERSION } from './python/constants.ts'

/**
 * public/_headers lists where the page may load things from (its
 * Content-Security-Policy). A host the app uses but the list leaves out
 * would be blocked on the live site only, where no test runs, so these
 * tests hold the list to the addresses in the code.
 */
const headers = readFileSync(
  new URL('../public/_headers', import.meta.url),
  'utf8',
)
const policyLine = headers
  .split('\n')
  .find((line) => line.trim().startsWith('Content-Security-Policy:'))
const policy = new Map(
  (policyLine ?? '')
    .replace(/^\s*Content-Security-Policy:/, '')
    .split(';')
    .map((part) => part.trim().split(/\s+/))
    .map(([name = '', ...sources]) => [name, sources] as const),
)
const sources = (name: string) => policy.get(name) ?? []

// The live project's address, as written in src/supabase/config.ts. It's
// read from the file because the code only hands it out in a built app.
const config = readFileSync(
  new URL('./supabase/config.ts', import.meta.url),
  'utf8',
)
const supabaseHost = /https:\/\/([a-z0-9]+\.supabase\.co)/.exec(config)?.[1]

describe('the security headers', () => {
  it('apply to every address', () => {
    expect(headers).toMatch(/^\/\*$/m)
  })

  it('let the app reach the live database, also over a live connection', () => {
    expect(supabaseHost).toBeDefined()
    expect(sources('connect-src')).toContain(`https://${supabaseHost}`)
    expect(sources('connect-src')).toContain(`wss://${supabaseHost}`)
  })

  it('let Python load from this site, and from nowhere else', () => {
    // An address on this site: it starts with one slash and names no host.
    expect(PYODIDE_PATH).toMatch(/^\/[^/]/)
    // Python is WebAssembly, which needs 'wasm-unsafe-eval' to start.
    expect(sources('script-src')).toEqual(["'self'", "'wasm-unsafe-eval'"])
    expect(sources('connect-src')).toContain("'self'")
    expect(sources('worker-src')).toContain("'self'")
  })

  it('know every outside address the code that runs Python names', () => {
    // Today that code names none (the test above holds the policy to that).
    // If a file in src/python ever names another host again, even in a
    // comment, this fails until the policy allows that host, for scripts
    // and for requests: the live site is the only place it would show.
    const folder = new URL('./python/', import.meta.url)
    const hosts = new Set<string>()
    for (const name of readdirSync(folder)) {
      if (!name.endsWith('.ts') || name.includes('.test.')) continue
      const code = readFileSync(new URL(name, folder), 'utf8')
      for (const [address] of code.matchAll(/https?:\/\/[\w.-]+/g)) {
        hosts.add(address)
      }
    }
    for (const host of hosts) {
      expect(sources('script-src')).toContain(host)
      expect(sources('connect-src')).toContain(host)
    }
  })

  it("let the browser keep Python's files, whose address has the version", () => {
    expect(PYODIDE_PATH).toBe(`/pyodide/v${PYODIDE_VERSION}/`)
    // The rule covers the folder the files are served from.
    expect(headers).toMatch(
      /^\/pyodide\/\*\n\s+Cache-Control: public, max-age=31536000, immutable$/m,
    )
  })

  it("don't ask for cross-origin isolation, which would block the videos", () => {
    // In Firefox, a page with these two headers can't show YouTube's player
    // (docs/devlog.md, 2026-12-06, item 9). Turning them on is a decision,
    // so it has to change this test too.
    expect(headers).not.toMatch(/^\s+Cross-Origin-Embedder-Policy:/m)
    expect(headers).not.toMatch(/^\s+Cross-Origin-Opener-Policy:/m)
  })

  it("let YouTube's no-cookie player show a lesson's video", () => {
    const resourceView = readFileSync(
      new URL('./content/resources.ts', import.meta.url),
      'utf8',
    )
    expect(resourceView).toContain('https://www.youtube-nocookie.com/embed/')
    expect(sources('frame-src')).toEqual(['https://www.youtube-nocookie.com'])
  })

  it('never let a script run from the page itself or from text', () => {
    expect(sources('script-src')).not.toContain("'unsafe-inline'")
    expect(sources('script-src')).not.toContain("'unsafe-eval'")
    expect(sources('default-src')).toEqual(["'self'"])
    expect(sources('object-src')).toEqual(["'none'"])
    expect(sources('frame-ancestors')).toEqual(["'none'"])
  })

  it('send the other protections too', () => {
    expect(headers).toMatch(/^\s+X-Content-Type-Options: nosniff$/m)
    expect(headers).toMatch(
      /^\s+Referrer-Policy: strict-origin-when-cross-origin$/m,
    )
  })
})
