import type { CheckReport } from './protocol.ts'

/**
 * A 14-digit code for a text: the "cyrb53" hash. tools/wrong_feedback.py
 * has the same sum in Python, and the two must agree digit for digit (the
 * tests on both sides use the same examples). It isn't secret and doesn't
 * need to be: it only has to make two different check results very
 * unlikely to share a code.
 */
export function shortHash(text: string): string {
  let h1 = 0xdeadbeef
  let h2 = 0x41c6ce57
  for (let at = 0; at < text.length; at += 1) {
    const unit = text.charCodeAt(at)
    h1 = Math.imul(h1 ^ unit, 2654435761)
    h2 = Math.imul(h2 ^ unit, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507)
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507)
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  // The low 21 bits of h2, then all 32 of h1: 53 bits, as 14 hex digits.
  const high = (h2 & 0x1fffff).toString(16).padStart(6, '0')
  const low = (h1 >>> 0).toString(16).padStart(8, '0')
  return high + low
}

/**
 * How a Check went, as a short code: every test's name, whether it passed,
 * and its message. Two programs that fail in exactly the same way get the
 * same code. An exercise's known-wrong solutions each have theirs written
 * down (wrong/feedback.yaml), so the page can recognise a learner's result
 * as one of them and say what that mistake is.
 */
export function fingerprintOf(report: CheckReport): string {
  if (report.status !== 'ok') return shortHash(`error\u001f${report.message}`)
  return shortHash(
    report.results
      .map(
        (result) =>
          `${result.name}\u001f${result.outcome}\u001f${result.message}`,
      )
      .join('\u001e'),
  )
}
