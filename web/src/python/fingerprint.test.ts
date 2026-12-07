import { describe, expect, it } from 'vitest'
import { fingerprintOf, shortHash } from './fingerprint.ts'

// The same examples, with the same answers, are in
// tools/tests/test_wrong_feedback.py: the Python and JavaScript sums must
// agree, or the page would never recognise a known mistake.
describe('shortHash', () => {
  it.each([
    ['', '0bdcb81aee8d83'],
    ['a', '1c2ba782c97901'],
    ['test_table\u001ffail\u001fExpected 5 3', '0ad43599fc1e30'],
    ['naïve × 🙂', '025c983bdfbb2b'],
  ])('gives %j the code Python gives it', (text, code) => {
    expect(shortHash(text)).toBe(code)
  })
})

describe('fingerprintOf', () => {
  const report = {
    status: 'ok' as const,
    message: '',
    passed: 1,
    total: 2,
    results: [
      {
        name: 'test_a',
        description: 'A.',
        outcome: 'pass' as const,
        message: '',
      },
      {
        name: 'test_b',
        description: 'B.',
        outcome: 'fail' as const,
        message: 'Expected 3',
      },
    ],
  }

  it("reads each test's name, outcome and message, as Python does", () => {
    expect(fingerprintOf(report)).toBe('056db85c3bc2cd')
  })

  it('differs when a message differs', () => {
    const other = structuredClone(report)
    other.results[1]!.message = 'Expected 4'
    expect(fingerprintOf(other)).not.toBe(fingerprintOf(report))
  })

  it("doesn't depend on a test's description, which a writer may reword", () => {
    const other = structuredClone(report)
    other.results[0]!.description = 'Reworded.'
    expect(fingerprintOf(other)).toBe(fingerprintOf(report))
  })

  it('reads a check that could not run by its message', () => {
    expect(
      fingerprintOf({
        status: 'error',
        message: 'SyntaxError: bad',
        passed: 0,
        total: 0,
        results: [],
      }),
    ).toBe('174cd03fa27c32')
  })
})
