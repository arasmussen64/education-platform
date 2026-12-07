import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createErrorReporter,
  describeError,
  type ErrorReport,
  MAX_MESSAGE_CHARS,
  MAX_PER_VISIT,
  MAX_STACK_CHARS,
  MAX_STACK_LINES,
  withoutQueries,
} from './errorReport.ts'

const ADA = '11111111-1111-1111-1111-111111111111'

/** A reporter that collects what it would have saved. */
function setup(send?: (report: ErrorReport) => Promise<boolean>) {
  const sent: ErrorReport[] = []
  const reporter = createErrorReporter({
    send:
      send ??
      (async (report) => {
        sent.push(report)
        return true
      }),
    build: 'abc1234',
    path: () => '/topic/py.variables',
    userAgent: () => 'TestBrowser/1.0',
  })
  return { reporter, sent }
}

/** Lets the promises a report started finish. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

afterEach(() => {
  vi.restoreAllMocks()
})

describe('withoutQueries', () => {
  it("cuts every address at its '?' or '#'", () => {
    expect(
      withoutQueries(
        'Failed to load https://example.com/a/b.js?code=SECRET&x=1 (see https://example.com/page#frag)',
      ),
    ).toBe(
      'Failed to load https://example.com/a/b.js (see https://example.com/page)',
    )
  })

  it('leaves other text alone', () => {
    expect(withoutQueries('x is not a function? really')).toBe(
      'x is not a function? really',
    )
  })
})

describe('describeError', () => {
  it("gives an Error's name, message and the top of its stack", () => {
    const error = new TypeError('x is not a function')
    error.stack = Array.from(
      { length: 40 },
      (_, n) => `    at f${n} (a.js)`,
    ).join('\n')
    const { message, stack } = describeError(error)
    expect(message).toBe('TypeError: x is not a function')
    expect(stack?.split('\n')).toHaveLength(MAX_STACK_LINES)
  })

  it('cuts a long message and a long stack to what the table takes', () => {
    const error = new Error('m'.repeat(2000))
    error.stack = 's'.repeat(10_000)
    const { message, stack } = describeError(error)
    expect(message).toHaveLength(MAX_MESSAGE_CHARS)
    expect(stack).toHaveLength(MAX_STACK_CHARS)
  })

  it('takes a thrown string, and a page that answered with a status', () => {
    expect(describeError('it broke')).toEqual({
      message: 'it broke',
      stack: null,
    })
    expect(
      describeError({ status: 404, statusText: 'Not Found' }).message,
    ).toBe('404 Not Found')
  })

  it('never sends the contents of something else that was thrown', () => {
    expect(describeError({ answer: 'my secret answer' }).message).toBe(
      'A object was thrown',
    )
    expect(describeError(undefined).message).toBe('A undefined was thrown')
  })

  it('removes query strings from the message and the stack', () => {
    const error = new Error('Loading https://x.test/a.js?code=SECRET failed')
    error.stack = 'Error\n    at https://x.test/a.js?code=SECRET:1:1'
    const { message, stack } = describeError(error)
    expect(message).not.toContain('SECRET')
    expect(stack).not.toContain('SECRET')
  })
})

describe('the error reporter', () => {
  it('sends a report with the path, the build and the browser', async () => {
    const { reporter, sent } = setup()
    reporter.setUser(ADA)
    reporter.report(new Error('boom'), 'error')
    await settle()
    expect(sent).toEqual([
      {
        user_id: ADA,
        source: 'error',
        message: 'Error: boom',
        stack: expect.stringContaining('boom'),
        path: '/topic/py.variables',
        build: 'abc1234',
        user_agent: 'TestBrowser/1.0',
      },
    ])
  })

  it('records nothing for a signed-out visitor', async () => {
    const { reporter, sent } = setup()
    reporter.setUser(null)
    reporter.report(new Error('boom'), 'error')
    await settle()
    expect(sent).toEqual([])
  })

  it('holds errors until it knows who is signed in', async () => {
    const { reporter, sent } = setup()
    reporter.report(new Error('early'), 'error')
    await settle()
    expect(sent).toEqual([])
    reporter.setUser(ADA)
    await settle()
    expect(sent.map((report) => report.message)).toEqual(['Error: early'])
  })

  it('throws held errors away when the visitor turns out to be signed out', async () => {
    const { reporter, sent } = setup()
    reporter.report(new Error('early'), 'error')
    reporter.setUser(null)
    reporter.setUser(ADA)
    await settle()
    expect(sent).toEqual([])
  })

  it('sends the same error once a visit', async () => {
    const { reporter, sent } = setup()
    reporter.setUser(ADA)
    for (let n = 0; n < 5; n++) reporter.report(new Error('boom'), 'error')
    // The same message caught somewhere else is a different report.
    reporter.report(new Error('boom'), 'route')
    await settle()
    expect(sent.map((report) => report.source)).toEqual(['error', 'route'])
  })

  it(`sends at most ${MAX_PER_VISIT} a visit`, async () => {
    const { reporter, sent } = setup()
    reporter.setUser(ADA)
    for (let n = 0; n < 50; n++) {
      reporter.report(new Error(`boom ${n}`), 'error')
    }
    await settle()
    expect(sent).toHaveLength(MAX_PER_VISIT)
  })

  it("doesn't report the browser's harmless layout notice", async () => {
    const { reporter, sent } = setup()
    reporter.setUser(ADA)
    reporter.report(
      'ResizeObserver loop completed with undelivered notifications.',
      'error',
    )
    await settle()
    expect(sent).toEqual([])
  })

  it('goes quiet for the visit when a report cannot be saved, with one debug line', async () => {
    const debug = vi.spyOn(console, 'debug').mockImplementation(() => {})
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    // The table is missing: the database answers with an error.
    const send = vi.fn(async () => false)
    const { reporter } = setup(send)
    reporter.setUser(ADA)
    reporter.report(new Error('one'), 'error')
    reporter.report(new Error('two'), 'error')
    await settle()
    reporter.report(new Error('three'), 'error')
    await settle()
    // The first two were on their way before either failed; nothing after,
    // and nothing is tried again.
    expect(send).toHaveBeenCalledTimes(2)
    expect(debug).toHaveBeenCalledTimes(1)
    expect(error).not.toHaveBeenCalled()
  })

  it('goes quiet the same way when the server cannot be reached', async () => {
    const debug = vi.spyOn(console, 'debug').mockImplementation(() => {})
    const send = vi.fn(async () => {
      throw new Error('offline')
    })
    const { reporter } = setup(send)
    reporter.setUser(ADA)
    reporter.report(new Error('one'), 'error')
    await settle()
    reporter.report(new Error('two'), 'error')
    await settle()
    expect(send).toHaveBeenCalledTimes(1)
    expect(debug).toHaveBeenCalledTimes(1)
  })

  it('never throws, whatever it is given', () => {
    const reporter = createErrorReporter({
      send: async () => true,
      build: 'abc1234',
      path: () => {
        throw new Error('no window')
      },
      userAgent: () => 'x',
    })
    reporter.setUser(ADA)
    expect(() => reporter.report(new Error('boom'), 'error')).not.toThrow()
  })
})
