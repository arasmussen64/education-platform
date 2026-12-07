/**
 * The files the browser's Python (Pyodide) is made of, for the build and the
 * dev server (vite.config.ts): which they are, and where to get them.
 *
 * The site serves Python itself, from /pyodide/v<version>/ (PYODIDE_PATH),
 * so learner code needs no other host. None of these files is in git:
 *
 * - The runtime comes out of the `pyodide` npm package in node_modules.
 * - A topic's packages (ADR-0023: numpy) aren't in that npm package. Each is
 *   one .whl file, which is downloaded once from the Pyodide project's CDN,
 *   checked against the sha256 that pyodide-lock.json gives for it, and kept
 *   beside the runtime in node_modules/pyodide. That is the folder Pyodide
 *   itself keeps packages in when the tests run it in Node, so the tests and
 *   the build share one download.
 *
 * Node only (it reads and writes files), so the app's type check leaves it
 * out (tsconfig.app.json) and the build's includes it (tsconfig.node.json).
 */
import { createHash } from 'node:crypto'
import { glob, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parse as parseYaml } from 'yaml'
import { PYODIDE_VERSION } from '../python/constants.ts'
import { limiter } from './limiter.ts'

/** What pyodide.mjs asks for as Python starts, and pyodide.mjs itself. */
export const RUNTIME_FILES = [
  'pyodide.mjs',
  'pyodide.asm.mjs',
  'pyodide.asm.wasm',
  'python_stdlib.zip',
  'pyodide-lock.json',
]

/** Where the build downloads a package's file from. Never the browser. */
export const PACKAGE_SOURCE = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`

/** How often a download is tried before the build gives up. */
const ATTEMPTS = 4

/** The part of pyodide-lock.json this reads. */
export type Lockfile = {
  packages: Record<
    string,
    { file_name: string; sha256: string; depends: string[] }
  >
}

/** A package's file, and the checksum its bytes must have. */
export type PackageFile = { fileName: string; sha256: string }

/** Every package a topic declares in its topic.yaml (ADR-0023), sorted. */
export async function declaredPackages(
  topicsFolder: string,
): Promise<string[]> {
  // A few files at a time, like the build's other readers (vite.config.ts).
  const aFewAtATime = limiter(32)
  const files: string[] = []
  for await (const file of glob('*/topic.yaml', { cwd: topicsFolder })) {
    files.push(file)
  }
  const names = new Set<string>()
  await Promise.all(
    files.map(async (file) => {
      const text = await aFewAtATime(() =>
        readFile(join(topicsFolder, file), 'utf-8'),
      )
      const topic = parseYaml(text) as { packages?: string[] }
      for (const name of topic.packages ?? []) names.add(name)
    }),
  )
  return [...names].sort()
}

/**
 * The files to serve so that `names` can be loaded: each package's own file
 * and those of the packages it depends on, as the lock file lists them.
 */
export function packageFiles(lock: Lockfile, names: string[]): PackageFile[] {
  const files = new Map<string, PackageFile>()
  const visit = (name: string) => {
    // The lock file's keys are lower case, whatever a topic wrote.
    const entry = lock.packages[name.toLowerCase()]
    if (!entry) {
      throw new Error(
        `"${name}" isn't a package Pyodide ${PYODIDE_VERSION} has (pyodide-lock.json).`,
      )
    }
    if (files.has(entry.file_name)) return
    files.set(entry.file_name, {
      fileName: entry.file_name,
      sha256: entry.sha256,
    })
    for (const dependency of entry.depends) visit(dependency)
  }
  for (const name of names) visit(name)
  return [...files.values()].sort((a, b) =>
    a.fileName.localeCompare(b.fileName),
  )
}

function sha256Of(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex')
}

/** The stand-ins a test passes for the network and the wait between tries. */
export type FetchOptions = {
  fetch?: (url: string) => Promise<Response>
  wait?: (ms: number) => Promise<void>
}

/**
 * The bytes of a package's file: from `folder` if it's already there and
 * whole, else downloaded, checked and saved there.
 *
 * A file whose checksum is wrong is never used, wherever it came from: a
 * half-written download, or a CDN serving something else, fails the build
 * instead of reaching a learner. A download is tried a few times, waiting
 * longer each time, so one dropped connection doesn't fail a build.
 */
export async function packageFileBytes(
  folder: string,
  file: PackageFile,
  {
    fetch: fetchFile = (url) => fetch(url),
    wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  }: FetchOptions = {},
): Promise<Uint8Array> {
  const path = join(folder, file.fileName)
  try {
    const kept = await readFile(path)
    if (sha256Of(kept) === file.sha256) return kept
  } catch {
    // Not downloaded yet.
  }

  const url = PACKAGE_SOURCE + file.fileName
  let problem = ''
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    try {
      const response = await fetchFile(url)
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const bytes = new Uint8Array(await response.arrayBuffer())
      if (sha256Of(bytes) !== file.sha256) {
        throw new Error("its sha256 isn't the one in pyodide-lock.json")
      }
      // Written under another name first, so a build stopped half-way
      // can't leave half a file under the real one.
      await writeFile(`${path}.part`, bytes)
      await rename(`${path}.part`, path)
      return bytes
    } catch (error) {
      problem = error instanceof Error ? error.message : String(error)
      if (attempt < ATTEMPTS) await wait(1000 * 2 ** (attempt - 1))
    }
  }
  throw new Error(
    `Couldn't download ${url} after ${ATTEMPTS} tries: ${problem}`,
  )
}

/** The Content-Type the dev server sends for one of Python's files. */
export function contentTypeOf(fileName: string): string {
  if (fileName.endsWith('.mjs')) return 'text/javascript'
  if (fileName.endsWith('.wasm')) return 'application/wasm'
  if (fileName.endsWith('.json')) return 'application/json'
  return 'application/octet-stream'
}
