// Runs in a Web Worker: a background thread, so long-running Python never
// freezes the page. The app talks to it only through messages (protocol.ts).
import type { PyodideAPI } from 'pyodide'
import { PYODIDE_PATH } from './constants.ts'
import type { WorkerRequest, WorkerResponse } from './protocol.ts'
import {
  installHarness,
  runChecks,
  runProgram,
  traceProgram,
} from './session.ts'

// A typed view of the worker's global scope.
const scope = self as unknown as {
  postMessage(message: WorkerResponse): void
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null
}

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

async function boot(): Promise<PyodideAPI> {
  // Pyodide comes from this site itself (PYODIDE_PATH), pinned to the version
  // in constants.ts. The address is put together here, not written in the
  // import, because the files aren't part of the app's bundle: the build
  // copies them in beside it (vite.config.ts, pythonFiles).
  const indexURL = new URL(PYODIDE_PATH, self.location.origin).href
  const pyodideModule = (await import(
    /* @vite-ignore */ `${indexURL}pyodide.mjs`
  )) as typeof import('pyodide')
  // Packages load from the same folder: Pyodide looks for them beside its
  // lock file, which is in indexURL.
  const pyodide = await pyodideModule.loadPyodide({ indexURL })
  installHarness(pyodide)
  return pyodide
}

// The page's way to stop a running program without throwing this worker
// away (runner.ts), when the browser allows it. Null when it doesn't.
let interruptBuffer: Uint8Array | null = null

const ready = boot()

ready.then(
  () => scope.postMessage({ type: 'ready' }),
  (error: unknown) =>
    scope.postMessage({ type: 'load-error', message: describe(error) }),
)

scope.onmessage = async (event) => {
  const request = event.data
  if (request.type === 'use-interrupts') {
    // No reply: if Python never started, there's nothing to interrupt, and
    // the page has already been told (load-error).
    const pyodide = await ready.catch(() => null)
    if (pyodide) {
      pyodide.setInterruptBuffer(request.buffer)
      interruptBuffer = request.buffer
    }
    return
  }
  try {
    const pyodide = await ready
    // A request to stop that arrived just as the last program finished would
    // otherwise stop this one.
    if (interruptBuffer) interruptBuffer[0] = 0
    if (request.type === 'run') {
      const result = runProgram(
        pyodide,
        request.code,
        request.stdin,
        request.seed,
      )
      scope.postMessage({ id: request.id, type: 'run-result', result })
    } else if (request.type === 'trace') {
      const trace = traceProgram(
        pyodide,
        request.code,
        request.stdin,
        request.seed,
      )
      scope.postMessage({ id: request.id, type: 'trace-result', trace })
    } else if (request.type === 'load') {
      // The packages a topic declares (ADR-0023) come from the same folder
      // as Pyodide itself, once per worker; a second load is a no-op.
      await pyodide.loadPackage(request.packages, {
        messageCallback: () => undefined,
      })
      scope.postMessage({ id: request.id, type: 'load-result' })
    } else {
      const report = runChecks(pyodide, request.code, request.tests)
      scope.postMessage({ id: request.id, type: 'check-result', report })
    }
  } catch (error) {
    scope.postMessage({
      id: request.id,
      type: 'internal-error',
      message: describe(error),
    })
  }
}
