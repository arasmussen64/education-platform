// "Are you remembering?" (the top-tier plan, item 7): a check on the review
// scheduler, in the learner's own numbers.
//
// Each time a review is taken, the scheduler has a prediction: the chance,
// from 0 to 1, that the topic is still remembered (fsrs.ts's forgetting
// curve). Reviews are timed to land when that chance is about 90%. This
// file compares the predictions with what happened. If the app expected
// nine in ten to be remembered and eight in ten were, reviews are coming
// too late for this learner; if all ten were, they could come later.
//
// The name for this comparison is "calibration": a forecast is well
// calibrated when things it gives a 90% chance happen 90% of the time.
//
// Like the rest of progress, nothing is stored: it's worked out from the
// review history on every visit.
import { retrievability } from './fsrs.ts'
import type { ReviewPoint } from './implicit.ts'

/** Below this many reviews, nothing is said: it would be noise. */
export const FEWEST_REVIEWS = 20
/** A group with fewer reviews than this shows its count, not a share. */
export const FEWEST_IN_GROUP = 5
/** The two shares must differ by at least this much to be called different. */
export const SMALLEST_GAP = 0.05

/** The groups of predictions, from the least sure to the most. */
const RANGES = [
  { id: 'under-70', label: 'Under 70%', from: 0, to: 0.7 },
  { id: '70-80', label: '70% to 80%', from: 0.7, to: 0.8 },
  { id: '80-90', label: '80% to 90%', from: 0.8, to: 0.9 },
  // A review taken on the day it falls due is predicted at just over 90%.
  { id: '90-100', label: '90% to 100%', from: 0.9, to: Infinity },
] as const

/** Some reviews, with what was predicted for them and what happened. */
export type Tally = {
  reviews: number
  /** How many were remembered: rated anything but Again. */
  remembered: number
  /** The average prediction, 0 to 1. Zero when there are no reviews. */
  expected: number
}

/** The reviews whose prediction fell in one range. */
export type Group = Tally & {
  id: (typeof RANGES)[number]['id']
  /** The range in words: "80% to 90%". */
  label: string
}

/** Every review, and the same reviews split by what was predicted. */
export type Remembering = Tally & { groups: Group[] }

/**
 * The chance the scheduler gave of remembering at one review. `multiplier`
 * is the learner's personal forgetting curve (personal.ts): 1 until it has
 * been fitted.
 */
export function predictedRecall(point: ReviewPoint, multiplier = 1): number {
  return retrievability(point.elapsedDays, point.stability * multiplier)
}

function tally(points: ReviewPoint[], multiplier: number): Tally {
  let remembered = 0
  let predicted = 0
  for (const point of points) {
    if (point.recalled) remembered += 1
    predicted += predictedRecall(point, multiplier)
  }
  return {
    reviews: points.length,
    remembered,
    expected: points.length === 0 ? 0 : predicted / points.length,
  }
}

/** The comparison, for all the reviews and for each range of predictions. */
export function remembering(
  points: ReviewPoint[],
  multiplier = 1,
): Remembering {
  return {
    ...tally(points, multiplier),
    groups: RANGES.map(({ id, label, from, to }) => ({
      id,
      label,
      ...tally(
        points.filter((point) => {
          const predicted = predictedRecall(point, multiplier)
          return predicted >= from && predicted < to
        }),
        multiplier,
      ),
    })),
  }
}

/** The share remembered, 0 to 1. Zero when there are no reviews. */
export function shareRemembered({ reviews, remembered }: Tally): number {
  return reviews === 0 ? 0 : remembered / reviews
}

/** How what happened compares with what was predicted. */
export type Reading =
  | 'too-few'
  | 'as-expected'
  /** Fewer remembered than predicted: reviews are coming late. */
  | 'forgetting-more'
  /** More remembered than predicted: reviews could come later. */
  | 'remembering-more'

/**
 * Reads a tally. A difference counts only when it's bigger than chance
 * alone would easily give. With few reviews, the share remembered jumps
 * about: one forgotten review in twenty moves it five points. The usual
 * measure of that jumpiness is the "standard error", √(p(1−p)/n) for a
 * share p of n reviews; a gap under two of them is treated as no gap.
 */
export function readingOf(tallied: Tally): Reading {
  if (tallied.reviews < FEWEST_REVIEWS) return 'too-few'
  const { expected, reviews } = tallied
  const standardError = Math.sqrt((expected * (1 - expected)) / reviews)
  const margin = Math.max(SMALLEST_GAP, 2 * standardError)
  const gap = shareRemembered(tallied) - expected
  if (gap < -margin) return 'forgetting-more'
  if (gap > margin) return 'remembering-more'
  return 'as-expected'
}

/** A share as a whole percentage: 0.876 is "88%". */
export function percent(share: number): string {
  return `${Math.round(share * 100)}%`
}

/** What each reading means, said plainly. */
const MEANING: Record<Exclude<Reading, 'too-few'>, string> = {
  'as-expected':
    'That is about what was expected: your reviews are coming at the right time.',
  'forgetting-more':
    'That is fewer than expected: your reviews have been coming a little late for you.',
  'remembering-more':
    'That is more than expected: your reviews have been coming sooner than you need.',
}

/**
 * The comparison in a sentence or two, for the Account page. `fitted` says
 * whether the app has already fitted its timing to this learner (their
 * personal forgetting curve), which decides what it says happens next.
 */
export function describeRemembering(tallied: Tally, fitted: boolean): string {
  const reading = readingOf(tallied)
  if (reading === 'too-few') {
    const left = FEWEST_REVIEWS - tallied.reviews
    const sofar =
      tallied.reviews === 0
        ? "You haven't taken a review yet."
        : `You've taken ${tallied.reviews === 1 ? 'one review' : `${tallied.reviews} reviews`} so far.`
    return `${sofar} This needs ${FEWEST_REVIEWS} before it can say anything that isn't chance; ${left === 1 ? 'one more to go' : `${left} more to go`}.`
  }
  const { reviews, remembered, expected } = tallied
  const what = `Across your ${reviews} reviews, the app expected you to remember about ${percent(expected)}. You remembered ${percent(shareRemembered(tallied))} (${remembered} of ${reviews}).`
  if (reading === 'as-expected') return `${what} ${MEANING[reading]}`
  const next = fitted
    ? 'The app has fitted its timing to you, and refits it after every review.'
    : 'Once you have enough reviews, the app fits its timing to you (your forgetting curve, below).'
  return `${what} ${MEANING[reading]} ${next}`
}
