// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { PYODIDE_INDEX_URL } from './python/constants.ts'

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

  it('let Python load from its CDN: the script, and its packages', () => {
    const cdn = new URL(PYODIDE_INDEX_URL).origin
    expect(sources('script-src')).toContain(cdn)
    expect(sources('connect-src')).toContain(cdn)
    // Python is WebAssembly, which needs this to start.
    expect(sources('script-src')).toContain("'wasm-unsafe-eval'")
    expect(sources('worker-src')).toContain("'self'")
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
