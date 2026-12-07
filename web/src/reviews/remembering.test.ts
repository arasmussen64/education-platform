import { describe, expect, it } from 'vitest'
import { retrievability } from './fsrs.ts'
import type { ReviewPoint } from './implicit.ts'
import {
  describeRemembering,
  FEWEST_REVIEWS,
  percent,
  predictedRecall,
  readingOf,
  remembering,
  shareRemembered,
} from './remembering.ts'

/**
 * `count` reviews, each taken when the average curve gave `predicted` as
 * the chance of remembering, of which the first `remembered` were.
 */
function reviews(
  predicted: number,
  count: number,
  remembered: number,
): ReviewPoint[] {
  const stability = 10
  // The forgetting curve turned round: the days after which recall is
  // `predicted`. R = (1 + 19/81 × t/S) ** -0.5, so t = S × (R**-2 − 1) × 81/19.
  const elapsedDays = (stability * (predicted ** -2 - 1) * 81) / 19
  return Array.from({ length: count }, (_, index) => ({
    stability,
    elapsedDays,
    recalled: index < remembered,
  }))
}

describe('predictedRecall', () => {
  it("is the forgetting curve's chance at the time of the review", () => {
    const point = { stability: 10, elapsedDays: 10, recalled: true }
    // Stability is the days until recall falls to 90%.
    expect(predictedRecall(point)).toBeCloseTo(0.9, 10)
    expect(predictedRecall(reviews(0.75, 1, 1)[0]!)).toBeCloseTo(0.75, 10)
  })

  it("uses the learner's own curve when there is one", () => {
    const point = { stability: 10, elapsedDays: 10, recalled: true }
    expect(predictedRecall(point, 2)).toBeCloseTo(retrievability(10, 20), 10)
    expect(predictedRecall(point, 2)).toBeGreaterThan(0.9)
  })
})

describe('remembering', () => {
  it('counts the reviews, the ones remembered, and the average prediction', () => {
    const result = remembering([
      ...reviews(0.95, 10, 10),
      ...reviews(0.75, 10, 5),
    ])
    expect(result.reviews).toBe(20)
    expect(result.remembered).toBe(15)
    expect(result.expected).toBeCloseTo(0.85, 10)
    expect(shareRemembered(result)).toBe(0.75)
  })

  it('groups the reviews by what was predicted', () => {
    const result = remembering([
      ...reviews(0.5, 2, 0),
      ...reviews(0.75, 4, 3),
      ...reviews(0.85, 6, 5),
      ...reviews(0.95, 8, 8),
    ])
    expect(
      result.groups.map(({ label, reviews: count, remembered }) => [
        label,
        count,
        remembered,
      ]),
    ).toEqual([
      ['Under 70%', 2, 0],
      ['70% to 80%', 4, 3],
      ['80% to 90%', 6, 5],
      ['90% to 100%', 8, 8],
    ])
    expect(result.groups[1]!.expected).toBeCloseTo(0.75, 10)
  })

  it('puts a review taken at once, predicted at 100%, in the top group', () => {
    const result = remembering([
      { stability: 5, elapsedDays: 0, recalled: true },
    ])
    expect(result.groups.at(-1)!.reviews).toBe(1)
  })

  it('moves the predictions with the personal curve', () => {
    // Predicted at 85% by the average curve; a memory that lasts twice as
    // long puts the same reviews above 90%.
    const points = reviews(0.85, 5, 5)
    expect(remembering(points).groups[2]!.reviews).toBe(5)
    expect(remembering(points, 2).groups[3]!.reviews).toBe(5)
  })

  it('is all zeros with no reviews', () => {
    const result = remembering([])
    expect(result).toMatchObject({ reviews: 0, remembered: 0, expected: 0 })
    expect(shareRemembered(result)).toBe(0)
  })
})

describe('readingOf', () => {
  it(`says nothing below ${FEWEST_REVIEWS} reviews`, () => {
    expect(readingOf(remembering(reviews(0.9, FEWEST_REVIEWS - 1, 0)))).toBe(
      'too-few',
    )
  })

  it('reads a share close to the prediction as expected', () => {
    // 90% expected, 88% remembered.
    expect(readingOf(remembering(reviews(0.9, 100, 88)))).toBe('as-expected')
  })

  it('reads far fewer remembered as forgetting more, far more as remembering more', () => {
    expect(readingOf(remembering(reviews(0.9, 100, 78)))).toBe(
      'forgetting-more',
    )
    expect(readingOf(remembering(reviews(0.8, 100, 95)))).toBe(
      'remembering-more',
    )
  })

  it('wants a bigger gap from fewer reviews', () => {
    // Ten points under: chance alone could do that to 20 reviews (two
    // standard errors is about 13 points), but not to 400 (3 points).
    expect(readingOf(remembering(reviews(0.9, 20, 16)))).toBe('as-expected')
    expect(readingOf(remembering(reviews(0.9, 400, 320)))).toBe(
      'forgetting-more',
    )
  })

  it('never calls a gap under five points a difference, however many reviews', () => {
    expect(readingOf(remembering(reviews(0.9, 5000, 4300)))).toBe('as-expected')
  })
})

describe('describeRemembering', () => {
  it('says how many more reviews it needs', () => {
    expect(describeRemembering(remembering([]), false)).toBe(
      "You haven't taken a review yet. This needs 20 before it can say anything that isn't chance; 20 more to go.",
    )
    expect(describeRemembering(remembering(reviews(0.9, 1, 1)), false)).toMatch(
      /^You've taken one review so far\..*19 more to go\.$/,
    )
    expect(
      describeRemembering(remembering(reviews(0.9, 19, 19)), false),
    ).toMatch(/^You've taken 19 reviews so far\..*one more to go\.$/)
  })

  it('gives both shares and reads them', () => {
    expect(describeRemembering(remembering(reviews(0.9, 50, 45)), false)).toBe(
      'Across your 50 reviews, the app expected you to remember about 90%. You remembered 90% (45 of 50). That is about what was expected: your reviews are coming at the right time.',
    )
  })

  it('says reviews are coming late, and what the app does about it', () => {
    const late = remembering(reviews(0.9, 50, 35))
    expect(describeRemembering(late, false)).toBe(
      'Across your 50 reviews, the app expected you to remember about 90%. You remembered 70% (35 of 50). That is fewer than expected: your reviews have been coming a little late for you. Once you have enough reviews, the app fits its timing to you (your forgetting curve, below).',
    )
    expect(describeRemembering(late, true)).toMatch(
      /The app has fitted its timing to you, and refits it after every review\.$/,
    )
  })

  it('says reviews could come later', () => {
    expect(
      describeRemembering(remembering(reviews(0.8, 50, 50)), true),
    ).toMatch(/You remembered 100% \(50 of 50\)\. That is more than expected/)
  })
})

describe('percent', () => {
  it('rounds to a whole percentage', () => {
    expect(percent(0.876)).toBe('88%')
    expect(percent(1)).toBe('100%')
  })
})
