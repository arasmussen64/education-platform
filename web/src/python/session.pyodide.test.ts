// @vitest-environment node
//
// Runs every harness scenario (harness/scenarios) inside real Pyodide and
// checks it gives exactly the result CPython gives in CI. This is what makes
// "the same verdict in the browser and on GitHub" true (v1 spec, F4).
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadPyodide, type PyodideAPI, version } from 'pyodide'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { PYODIDE_VERSION } from './constants.ts'
import {
  installHarness,
  runChecks,
  runProgram,
  traceProgram,
} from './session.ts'

const SCENARIOS = fileURLToPath(
  new URL('../../../harness/scenarios', import.meta.url),
)

let pyodide: PyodideAPI

beforeAll(async () => {
  pyodide = await loadPyodide()
  installHarness(pyodide)
}, 120_000)

describe('the Python harness under Pyodide', () => {
  it('uses the same Pyodide version the browser loads', () => {
    expect(version).toBe(PYODIDE_VERSION)
  })

  for (const name of readdirSync(SCENARIOS).sort()) {
    it(`matches the expected result for ${name}`, () => {
      const folder = join(SCENARIOS, name)
      const read = (file: string) => readFileSync(join(folder, file), 'utf8')
      const has = (file: string) => existsSync(join(folder, file))

      const expected: unknown = JSON.parse(read('expected.json'))
      // An empty trace.txt marks a Step through scenario (ADR-0022).
      const program = has('trace.txt') ? traceProgram : runProgram
      const actual = has('test_exercise.py')
        ? runChecks(pyodide, read('solution.py'), read('test_exercise.py'))
        : program(
            pyodide,
            read('solution.py'),
            has('stdin.txt') ? read('stdin.txt') : '',
            has('seed.txt') ? Number(read('seed.txt')) : null,
          )
      expect(actual).toEqual(expected)
    })
  }
})

// What the worker does when the page asks a program to stop (runner.ts):
// Pyodide reads a byte of memory the page can write to, and a 2 there (the
// SIGINT signal) makes Python raise KeyboardInterrupt. In the app the page
// writes it from another thread. Here there's one thread, so each test
// writes it before the program starts, and Python meets it within its first
// few steps. What matters is the same: the program stops, the page gets an
// error to turn into a time-out, and the next program runs as if nothing had
// happened.
describe('a program stopped with KeyboardInterrupt', () => {
  const SIGINT = 2
  const buffer = new Uint8Array(1)
  const hello = { output: 'hi\n', error: null, waiting_for_input: false }

  beforeAll(() => pyodide.setInterruptBuffer(buffer))
  afterAll(() => {
    // Back to a Python that can't be interrupted, as the scenarios above ran.
    pyodide.setInterruptBuffer(undefined as unknown as Uint8Array)
  })

  it('stops a Run that would never end, and the next Run is clean', () => {
    buffer[0] = SIGINT
    expect(() =>
      runProgram(pyodide, 'while True:\n    pass\n', '', null),
    ).toThrow(/KeyboardInterrupt/)
    // Python took the request: nothing is left to stop the next program.
    expect(buffer[0]).toBe(0)
    expect(runProgram(pyodide, 'print("hi")', '', null)).toEqual(hello)
  })

  it("stops a program that catches every Exception, as a learner's might", () => {
    // KeyboardInterrupt isn't an Exception, so `except Exception` and the
    // harness's own handlers let it through.
    const stubborn =
      'while True:\n    try:\n        pass\n    except Exception:\n        pass\n'
    buffer[0] = SIGINT
    expect(() => runProgram(pyodide, stubborn, '', null)).toThrow(
      /KeyboardInterrupt/,
    )
    // print() goes to the page again, not into the stopped program's output.
    expect(runProgram(pyodide, 'print("hi")', '', null)).toEqual(hello)
  })

  it('stops a Check, and the next Check reads the new files', () => {
    const tests =
      'from solution import double\n\ndef test_double():\n    """Doubles a number."""\n    assert double(2) == 4\n'
    buffer[0] = SIGINT
    expect(() => runChecks(pyodide, 'while True:\n    pass\n', tests)).toThrow(
      /KeyboardInterrupt/,
    )

    const report = runChecks(
      pyodide,
      'def double(n):\n    return n * 2\n',
      tests,
    )
    expect(report).toMatchObject({ status: 'ok', passed: 1, total: 1 })
  })

  it('stops a Step through, and the next one records the same as before', () => {
    const short = 'x = 1\nprint("hi")\n'
    const before = traceProgram(pyodide, short, '', null)
    expect(before.output).toBe('hi\n')

    buffer[0] = SIGINT
    expect(() =>
      traceProgram(pyodide, 'while True:\n    pass\n', '', null),
    ).toThrow(/KeyboardInterrupt/)

    // Recording is switched off again: a plain Run isn't slowed or changed.
    expect(runProgram(pyodide, 'print("hi")', '', null)).toEqual(hello)
    expect(traceProgram(pyodide, short, '', null)).toEqual(before)
  })
})
