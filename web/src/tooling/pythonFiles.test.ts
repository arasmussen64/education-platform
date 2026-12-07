// @vitest-environment node
import { createHash } from 'node:crypto'
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it, vi } from 'vitest'
import {
  contentTypeOf,
  declaredPackages,
  type Lockfile,
  PACKAGE_SOURCE,
  packageFileBytes,
  packageFiles,
  RUNTIME_FILES,
} from './pythonFiles.ts'

const PYODIDE = fileURLToPath(
  new URL('../../node_modules/pyodide/', import.meta.url),
)
const TOPICS = fileURLToPath(
  new URL('../../../content/topics/', import.meta.url),
)

/** Cloudflare's limit on one file of a site (25 MiB, checked 2026-12-06). */
const CLOUDFLARE_FILE_LIMIT = 25 * 1024 * 1024

const sha256Of = (text: string) =>
  createHash('sha256').update(text).digest('hex')

/** A made-up lock file: "plots" needs "arrays", which needs nothing. */
const lock: Lockfile = {
  packages: {
    arrays: { file_name: 'arrays-1.whl', sha256: 'aa', depends: [] },
    plots: { file_name: 'plots-2.whl', sha256: 'bb', depends: ['arrays'] },
  },
}

/** An empty folder outside the repository, for one test's downloads. */
const emptyFolder = () => mkdtempSync(join(tmpdir(), 'python-files-'))

const respond = (body: string, status = 200) =>
  Promise.resolve(new Response(body, { status }))

describe("the runtime's files", () => {
  it('are all in the pyodide npm package, each under the size limit', () => {
    for (const name of RUNTIME_FILES) {
      const size = readFileSync(join(PYODIDE, name)).length
      expect(size, name).toBeGreaterThan(0)
      expect(size, name).toBeLessThan(CLOUDFLARE_FILE_LIMIT)
    }
  })

  it('are everything pyodide.mjs asks for by name', () => {
    // If a new release starts loading another file, this says so here and
    // not as a Python that won't start on the live site.
    const loader = readFileSync(join(PYODIDE, 'pyodide.mjs'), 'utf8')
    const asked = new Set(
      [...loader.matchAll(/["'`]([\w.-]+\.(?:mjs|js|wasm|zip|json))["'`]/g)]
        .map((match) => match[1])
        .filter((name) => existsSync(join(PYODIDE, name))),
    )
    for (const name of asked) expect(RUNTIME_FILES).toContain(name)
  })
})

describe('packageFiles', () => {
  it("lists a package's file and those of what it depends on", () => {
    expect(packageFiles(lock, ['plots'])).toEqual([
      { fileName: 'arrays-1.whl', sha256: 'aa' },
      { fileName: 'plots-2.whl', sha256: 'bb' },
    ])
  })

  it('lists a file once, however many packages need it', () => {
    expect(packageFiles(lock, ['arrays', 'plots', 'Arrays'])).toHaveLength(2)
  })

  it("refuses a package Pyodide doesn't have", () => {
    expect(() => packageFiles(lock, ['pandas'])).toThrow(/"pandas" isn't/)
  })

  it("finds the few files the topics' packages need", async () => {
    const real = JSON.parse(
      readFileSync(join(PYODIDE, 'pyodide-lock.json'), 'utf8'),
    ) as Lockfile
    const names = await declaredPackages(TOPICS)
    expect(names).toContain('numpy')
    const files = packageFiles(real, names)
    // Each is one more file the site serves and the build downloads. A
    // package that pulls in dozens should be a decision, not a surprise.
    expect(files.length).toBeLessThanOrEqual(10)
    for (const file of files) {
      expect(file.sha256).toMatch(/^[0-9a-f]{64}$/)
    }
  })
})

describe('packageFileBytes', () => {
  const file = { fileName: 'arrays-1.whl', sha256: sha256Of('the wheel') }
  const noWait = () => Promise.resolve()

  it('downloads the file, checks it and keeps it', async () => {
    const folder = emptyFolder()
    const fetch = vi.fn(() => respond('the wheel'))
    const bytes = await packageFileBytes(folder, file, { fetch, wait: noWait })
    expect(Buffer.from(bytes).toString()).toBe('the wheel')
    expect(fetch).toHaveBeenCalledWith(`${PACKAGE_SOURCE}arrays-1.whl`)
    expect(readFileSync(join(folder, 'arrays-1.whl'), 'utf8')).toBe('the wheel')
  })

  it('uses the kept file without the network', async () => {
    const folder = emptyFolder()
    writeFileSync(join(folder, 'arrays-1.whl'), 'the wheel')
    const fetch = vi.fn(() => respond('never asked'))
    const bytes = await packageFileBytes(folder, file, { fetch, wait: noWait })
    expect(Buffer.from(bytes).toString()).toBe('the wheel')
    expect(fetch).not.toHaveBeenCalled()
  })

  it('downloads again when the kept file is damaged', async () => {
    const folder = emptyFolder()
    writeFileSync(join(folder, 'arrays-1.whl'), 'half a whe')
    const fetch = vi.fn(() => respond('the wheel'))
    await packageFileBytes(folder, file, { fetch, wait: noWait })
    expect(readFileSync(join(folder, 'arrays-1.whl'), 'utf8')).toBe('the wheel')
  })

  it('tries again after a dropped connection, waiting longer each time', async () => {
    const folder = emptyFolder()
    const fetch = vi
      .fn<(url: string) => Promise<Response>>()
      .mockRejectedValueOnce(new Error('connection reset'))
      .mockImplementationOnce(() => respond('busy', 503))
      .mockImplementation(() => respond('the wheel'))
    const wait = vi.fn(noWait)
    const bytes = await packageFileBytes(folder, file, { fetch, wait })
    expect(Buffer.from(bytes).toString()).toBe('the wheel')
    expect(wait.mock.calls).toEqual([[1000], [2000]])
  })

  it('never keeps or gives back a file with the wrong checksum', async () => {
    const folder = emptyFolder()
    const fetch = vi.fn(() => respond('something else'))
    await expect(
      packageFileBytes(folder, file, { fetch, wait: noWait }),
    ).rejects.toThrow(/after 4 tries: its sha256 isn't the one/)
    expect(fetch).toHaveBeenCalledTimes(4)
    expect(existsSync(join(folder, 'arrays-1.whl'))).toBe(false)
  })
})

describe('contentTypeOf', () => {
  it('names the types a browser insists on', () => {
    // A module script must be JavaScript, and WebAssembly only starts
    // quickly when it's served as WebAssembly.
    expect(contentTypeOf('pyodide.mjs')).toBe('text/javascript')
    expect(contentTypeOf('pyodide.asm.wasm')).toBe('application/wasm')
    expect(contentTypeOf('pyodide-lock.json')).toBe('application/json')
    expect(contentTypeOf('numpy-2.whl')).toBe('application/octet-stream')
  })
})
