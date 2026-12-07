import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { WorkerRequest, WorkerResponse } from './protocol.ts'
import { PythonRunner, type WorkerLike } from './runner.ts'

/** A stand-in for the real Python worker that each test controls by hand. */
class FakeWorker implements WorkerLike {
  onmessage: ((event: MessageEvent<WorkerResponse>) => void) | null = null
  onerror: ((event: ErrorEvent) => void) | null = null
  received: WorkerRequest[] = []
  terminated = false

  postMessage(message: WorkerRequest): void {
    this.received.push(message)
  }

  terminate(): void {
    this.terminated = true
  }

  /** Pretend the worker sent this message to the app. */
  reply(message: WorkerResponse): void {
    this.onmessage?.({ data: message } as MessageEvent<WorkerResponse>)
  }

  /** The id of the most recent request, for replying to it. */
  get lastId(): number {
    const last = this.received.at(-1)
    if (!last || !('id' in last)) throw new Error('No request received yet')
    return last.id
  }
}

function setup() {
  const workers: FakeWorker[] = []
  const runner = new PythonRunner(() => {
    const worker = new FakeWorker()
    workers.push(worker)
    return worker
  })
  return { runner, workers }
}

/**
 * A runner in a browser that lets the page share memory with the worker, so
 * a program can be stopped without replacing the worker. `buffers` holds the
 * memory made for each worker, in order.
 */
function setupWithInterrupts() {
  const workers: FakeWorker[] = []
  const buffers: Uint8Array[] = []
  const runner = new PythonRunner(
    () => {
      const worker = new FakeWorker()
      workers.push(worker)
      return worker
    },
    () => {
      const buffer = new Uint8Array(1)
      buffers.push(buffer)
      return buffer
    },
  )
  return { runner, workers, buffers }
}

/** Let pending promises and zero-delay timers run. */
const flush = () => vi.advanceTimersByTimeAsync(0)

/** Track whether a promise has settled yet. */
function watch(promise: Promise<unknown>) {
  const state = { settled: false }
  void promise.then(() => {
    state.settled = true
  })
  return state
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('PythonRunner', () => {
  it('waits until Python is ready before sending code', async () => {
    const { runner, workers } = setup()
    const outcome = runner.run('print(1)')
    await flush()
    expect(workers).toHaveLength(1)
    expect(workers[0].received).toHaveLength(0)

    workers[0].reply({ type: 'ready' })
    await flush()
    expect(workers[0].received).toEqual([
      { id: 1, type: 'run', code: 'print(1)', stdin: '', seed: null },
    ])

    const result = { output: '1\n', error: null, waiting_for_input: false }
    workers[0].reply({ id: 1, type: 'run-result', result })
    await expect(outcome).resolves.toEqual({ kind: 'done', result })
  })

  it('passes the typed input and the random seed to Python', async () => {
    const { runner, workers } = setup()
    void runner.run('code', { stdin: 'Ada\n', seed: 7 })
    await flush()
    workers[0].reply({ type: 'ready' })
    await flush()
    expect(workers[0].received).toEqual([
      { id: 1, type: 'run', code: 'code', stdin: 'Ada\n', seed: 7 },
    ])
  })

  it('returns check reports', async () => {
    const { runner, workers } = setup()
    const outcome = runner.check('code', 'tests')
    await flush()
    workers[0].reply({ type: 'ready' })
    await flush()
    const report = {
      status: 'ok' as const,
      message: '',
      passed: 1,
      total: 1,
      results: [],
    }
    workers[0].reply({
      id: workers[0].lastId,
      type: 'check-result',
      report,
    })
    await expect(outcome).resolves.toEqual({ kind: 'done', report })
  })

  it('stops code that runs too long and starts a fresh worker', async () => {
    const { runner, workers } = setup()
    const outcome = runner.run('while True: pass', { timeLimitMs: 5000 })
    const state = watch(outcome)
    await flush()
    workers[0].reply({ type: 'ready' })
    await flush()

    await vi.advanceTimersByTimeAsync(4999)
    expect(state.settled).toBe(false)

    await vi.advanceTimersByTimeAsync(1)
    await expect(outcome).resolves.toEqual({ kind: 'timeout' })
    expect(workers[0].terminated).toBe(true)
    expect(workers).toHaveLength(2)
  })

  it('runs requests one at a time, each with its own time limit', async () => {
    const { runner, workers } = setup()
    const first = runner.run('first', { timeLimitMs: 5000 })
    const second = runner.run('second', { timeLimitMs: 5000 })
    const secondState = watch(second)
    await flush()
    workers[0].reply({ type: 'ready' })
    await flush()
    expect(
      workers[0].received.map((request) =>
        'code' in request ? request.code : request.type,
      ),
    ).toEqual(['first'])

    await vi.advanceTimersByTimeAsync(4000)
    workers[0].reply({
      id: workers[0].lastId,
      type: 'run-result',
      result: { output: '', error: null, waiting_for_input: false },
    })
    await expect(first).resolves.toMatchObject({ kind: 'done' })
    await flush()
    expect(
      workers[0].received.map((request) =>
        'code' in request ? request.code : request.type,
      ),
    ).toEqual(['first', 'second'])

    // The second request started at 4s, so it isn't out of time at 8s.
    await vi.advanceTimersByTimeAsync(4000)
    expect(secondState.settled).toBe(false)
    workers[0].reply({
      id: workers[0].lastId,
      type: 'run-result',
      result: { output: 'ok\n', error: null, waiting_for_input: false },
    })
    await expect(second).resolves.toEqual({
      kind: 'done',
      result: { output: 'ok\n', error: null, waiting_for_input: false },
    })
  })

  it('reports when Python fails to load, then tries again', async () => {
    const { runner, workers } = setup()
    const outcome = runner.run('x')
    await flush()
    workers[0].reply({ type: 'load-error', message: 'You seem to be offline.' })
    await expect(outcome).resolves.toEqual({
      kind: 'failed',
      message: 'You seem to be offline.',
    })
    expect(workers[0].terminated).toBe(true)

    void runner.run('x')
    await flush()
    expect(workers).toHaveLength(2)
  })

  it('tells the app when Python fails to start, so it can be reported', async () => {
    const failures: unknown[] = []
    const workers: FakeWorker[] = []
    const runner = new PythonRunner(
      () => {
        const worker = new FakeWorker()
        workers.push(worker)
        return worker
      },
      undefined,
      (error) => failures.push(error),
    )
    const outcome = runner.run('x')
    await flush()
    workers[0].reply({ type: 'load-error', message: 'You seem to be offline.' })
    await outcome
    expect(failures).toEqual([new Error('You seem to be offline.')])
  })

  it('fails the current request if the worker crashes', async () => {
    const { runner, workers } = setup()
    await flush()
    const outcome = runner.run('x')
    await flush()
    workers[0].reply({ type: 'ready' })
    await flush()
    workers[0].onerror?.({ message: 'Out of memory' } as ErrorEvent)
    await expect(outcome).resolves.toEqual({
      kind: 'failed',
      message: 'Out of memory',
    })
    expect(workers[0].terminated).toBe(true)
    expect(workers).toHaveLength(2)
  })

  it('passes internal errors through as failures', async () => {
    const { runner, workers } = setup()
    const outcome = runner.run('x')
    await flush()
    workers[0].reply({ type: 'ready' })
    await flush()
    workers[0].reply({
      id: workers[0].lastId,
      type: 'internal-error',
      message: 'Something broke',
    })
    await expect(outcome).resolves.toEqual({
      kind: 'failed',
      message: 'Something broke',
    })
  })

  describe('where the page can ask Python to stop', () => {
    const result = { output: '', error: null, waiting_for_input: false }

    /** Start a run with a 5 second limit on a worker that's ready. */
    async function startRun() {
      const context = setupWithInterrupts()
      const outcome = context.runner.run('while True: pass', {
        timeLimitMs: 5000,
      })
      await flush()
      context.workers[0].reply({ type: 'ready' })
      await flush()
      return { ...context, outcome, state: watch(outcome) }
    }

    it("doesn't share memory in a browser that can't (this test's own)", async () => {
      // jsdom, like the live site today, isn't cross-origin isolated.
      const { runner, workers } = setup()
      void runner.run('x')
      await flush()
      workers[0].reply({ type: 'ready' })
      await flush()
      expect(workers[0].received.map((r) => r.type)).toEqual(['run'])
    })

    it('gives each worker its shared memory before its first request', async () => {
      const { workers, buffers } = await startRun()
      expect(workers[0].received).toEqual([
        { type: 'use-interrupts', buffer: buffers[0] },
        { id: 1, type: 'run', code: 'while True: pass', stdin: '', seed: null },
      ])
    })

    it('asks Python to stop at the time limit, and keeps the worker', async () => {
      const { runner, workers, buffers, outcome, state } = await startRun()
      await vi.advanceTimersByTimeAsync(4999)
      expect(buffers[0][0]).toBe(0)

      await vi.advanceTimersByTimeAsync(1)
      // 2 is SIGINT: Python raises KeyboardInterrupt.
      expect(buffers[0][0]).toBe(2)
      // Not settled yet: the next request mustn't start until Python stops.
      expect(state.settled).toBe(false)

      // The worker reports the KeyboardInterrupt as an error of its own.
      workers[0].reply({
        id: workers[0].lastId,
        type: 'internal-error',
        message: 'KeyboardInterrupt',
      })
      // What the caller is told is what a time-out has always been.
      await expect(outcome).resolves.toEqual({ kind: 'timeout' })
      expect(workers[0].terminated).toBe(false)
      expect(workers).toHaveLength(1)

      // The same worker runs the next program, with no reload.
      const next = runner.run('print(1)')
      await flush()
      expect(workers[0].received.at(-1)).toMatchObject({ code: 'print(1)' })
      workers[0].reply({ id: workers[0].lastId, type: 'run-result', result })
      await expect(next).resolves.toEqual({ kind: 'done', result })

      // Long after, nothing left over replaces the worker.
      await vi.advanceTimersByTimeAsync(60_000)
      expect(workers).toHaveLength(1)
    })

    it('still calls it a time-out when the program finishes a moment late', async () => {
      const { workers, outcome } = await startRun()
      await vi.advanceTimersByTimeAsync(5000)
      workers[0].reply({ id: workers[0].lastId, type: 'run-result', result })
      await expect(outcome).resolves.toEqual({ kind: 'timeout' })
      expect(workers[0].terminated).toBe(false)
    })

    it("replaces the worker when Python doesn't stop in time", async () => {
      // A program that catches KeyboardInterrupt, or is inside one long
      // step, never answers.
      const { workers, outcome, state } = await startRun()
      await vi.advanceTimersByTimeAsync(5000 + 999)
      expect(state.settled).toBe(false)
      expect(workers[0].terminated).toBe(false)

      await vi.advanceTimersByTimeAsync(1)
      await expect(outcome).resolves.toEqual({ kind: 'timeout' })
      expect(workers[0].terminated).toBe(true)
      expect(workers).toHaveLength(2)
    })

    it('gives the fresh worker memory of its own', async () => {
      const { runner, workers, buffers } = await startRun()
      await vi.advanceTimersByTimeAsync(6000)
      void runner.run('print(1)')
      await flush()
      workers[1].reply({ type: 'ready' })
      await flush()
      expect(buffers).toHaveLength(2)
      expect(workers[1].received[0]).toEqual({
        type: 'use-interrupts',
        buffer: buffers[1],
      })
      expect(buffers[1][0]).toBe(0)
    })

    it('stops Check and Step through the same way', async () => {
      const { runner, workers, buffers } = setupWithInterrupts()
      const check = runner.check('code', 'tests', { timeLimitMs: 1000 })
      const trace = runner.trace('code', { timeLimitMs: 1000 })
      await flush()
      workers[0].reply({ type: 'ready' })
      await flush()

      await vi.advanceTimersByTimeAsync(1000)
      expect(buffers[0][0]).toBe(2)
      workers[0].reply({
        id: workers[0].lastId,
        type: 'internal-error',
        message: 'KeyboardInterrupt',
      })
      await expect(check).resolves.toEqual({ kind: 'timeout' })

      // The real worker clears the request as it starts the next program.
      buffers[0][0] = 0
      await vi.advanceTimersByTimeAsync(1000)
      expect(buffers[0][0]).toBe(2)
      workers[0].reply({
        id: workers[0].lastId,
        type: 'internal-error',
        message: 'KeyboardInterrupt',
      })
      await expect(trace).resolves.toEqual({ kind: 'timeout' })
      expect(workers).toHaveLength(1)
    })

    it("replaces the worker when a package's download takes too long", async () => {
      // A download isn't Python running: there's nothing to interrupt.
      const { runner, workers, buffers } = setupWithInterrupts()
      const outcome = runner.run('x', { packages: ['numpy'] })
      await flush()
      workers[0].reply({ type: 'ready' })
      await flush()
      await vi.advanceTimersByTimeAsync(120_000)
      await expect(outcome).resolves.toMatchObject({ kind: 'failed' })
      expect(buffers[0][0]).toBe(0)
      expect(workers[0].terminated).toBe(true)
    })

    it('fails a stopped request at once if the worker crashes instead', async () => {
      const { workers, outcome } = await startRun()
      await vi.advanceTimersByTimeAsync(5000)
      workers[0].onerror?.({ message: 'Out of memory' } as ErrorEvent)
      await expect(outcome).resolves.toEqual({
        kind: 'failed',
        message: 'Out of memory',
      })
      // One fresh worker, and the wait for an answer doesn't make another.
      await vi.advanceTimersByTimeAsync(5000)
      expect(workers).toHaveLength(2)
    })
  })

  describe("a topic's packages (ADR-0023)", () => {
    const result = { output: '', error: null, waiting_for_input: false }

    it('loads them once, before the first request that needs them', async () => {
      const { runner, workers } = setup()
      const first = runner.run('import numpy', { packages: ['numpy'] })
      await flush()
      workers[0].reply({ type: 'ready' })
      await flush()
      expect(workers[0].received).toEqual([
        { id: 1, type: 'load', packages: ['numpy'] },
      ])
      workers[0].reply({ id: 1, type: 'load-result' })
      await flush()
      expect(workers[0].received.map((r) => r.type)).toEqual(['load', 'run'])
      workers[0].reply({ id: workers[0].lastId, type: 'run-result', result })
      await expect(first).resolves.toEqual({ kind: 'done', result })

      // Already loaded: the next request goes straight through.
      const second = runner.check('import numpy', 'tests', {
        packages: ['numpy'],
      })
      await flush()
      expect(workers[0].received.map((r) => r.type)).toEqual([
        'load',
        'run',
        'check',
      ])
      const report = {
        status: 'ok' as const,
        message: '',
        passed: 0,
        total: 0,
        results: [],
      }
      workers[0].reply({ id: workers[0].lastId, type: 'check-result', report })
      await expect(second).resolves.toMatchObject({ kind: 'done' })
    })

    it('loads them again for the fresh worker after a time-out', async () => {
      const { runner, workers } = setup()
      const first = runner.run('x', { packages: ['numpy'], timeLimitMs: 1000 })
      await flush()
      workers[0].reply({ type: 'ready' })
      await flush()
      workers[0].reply({ id: workers[0].lastId, type: 'load-result' })
      await flush()
      await vi.advanceTimersByTimeAsync(1000)
      await expect(first).resolves.toEqual({ kind: 'timeout' })

      const second = runner.run('x', { packages: ['numpy'] })
      await flush()
      workers[1].reply({ type: 'ready' })
      await flush()
      expect(workers[1].received.map((r) => r.type)).toEqual(['load'])
      workers[1].reply({ id: workers[1].lastId, type: 'load-result' })
      await flush()
      workers[1].reply({ id: workers[1].lastId, type: 'run-result', result })
      await expect(second).resolves.toEqual({ kind: 'done', result })
    })

    it('reports a load that takes too long as a failure, not a time-out', async () => {
      const { runner, workers } = setup()
      const outcome = runner.run('x', { packages: ['numpy'] })
      await flush()
      workers[0].reply({ type: 'ready' })
      await flush()
      await vi.advanceTimersByTimeAsync(120_000)
      await expect(outcome).resolves.toEqual({
        kind: 'failed',
        message:
          'Loading numpy took too long. Check your connection and try again.',
      })
    })
  })
})
