// Grading an estimate question (ADR-0024): reading what the learner typed as
// a number, and judging it against the item's tolerance. The validator
// (tools/validate_content.py) proved that the tolerance accepts the answer
// and none of the known mistakes, judging the edges the same way as here.
import type { EstimateItem, EstimateMistake } from './types.ts'

/** What the learner typed, read as a number, or what to say if it can't be. */
export type Reading =
  { ok: true; number: number } | { ok: false; message: string }

/**
 * Digits, with commas only between groups of three, and a point for
 * decimals: 1168, 1,168, 27.5 and .5. Not 11,68, which in much of Europe
 * means 11.68, so reading it as 1168 would be a guess.
 */
const PLAIN_NUMBER = /^(?:(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?|\.\d+)$/
/** A plus or minus sign (− too, as some keyboards type it), then a currency sign. */
const SIGN_AND_CURRENCY = /^([-+−]?)\s*\p{Sc}?\s*/u

export const NOT_A_NUMBER =
  'Type a number, like 1168, 1,168 or 27.5: a point for decimals, and commas only between thousands.'

/** Whether the answer is a percentage, so a % typed after it belongs there. */
export function isPercentUnit(unit: string): boolean {
  return /^\s*(?:%|percent(?:age)?\b)/i.test(unit)
}

/**
 * Reads what the learner typed as a number, forgiving the ways people
 * write one: spaces around it, a currency sign in front ($1,168), commas
 * between thousands, and a % after it when the answer is a percentage.
 * Anything else ("about 1200", "1.2k") isn't guessed at: the message says
 * how to type it, and nothing is counted.
 */
export function readNumber(typed: string, unit: string): Reading {
  let text = typed.trim()
  if (text === '') return { ok: false, message: 'Type a number first.' }
  if (text.endsWith('%')) {
    if (!isPercentUnit(unit)) {
      return {
        ok: false,
        message: `Leave out the %: the answer is in ${unit}.`,
      }
    }
    text = text.slice(0, -1).trimEnd()
  }
  const [front = '', sign = ''] = SIGN_AND_CURRENCY.exec(text) ?? []
  const digits = text.slice(front.length)
  if (!PLAIN_NUMBER.test(digits)) return { ok: false, message: NOT_A_NUMBER }
  const number = Number(digits.replaceAll(',', ''))
  // A number of more than about 300 digits is too big for JavaScript, which
  // reads it as Infinity.
  if (!Number.isFinite(number)) return { ok: false, message: NOT_A_NUMBER }
  return { ok: true, number: sign === '' || sign === '+' ? number : -number }
}

/** How far from the answer a number may be and still count as right. */
export function allowance(item: EstimateItem): number {
  const { tolerance } = item
  return 'absolute' in tolerance
    ? tolerance.absolute
    : (Math.abs(item.answer) * tolerance.percent) / 100
}

/**
 * A hair of slack at the edges, because sums of decimals are a hair off in
 * the computer's binary numbers: 27.4 - 27.5 is -0.10000000000000142, which
 * would put 27.4 just outside "within 0.1 of 27.5". The validator works the
 * edges out exactly, so a number on the edge is accepted by both.
 *
 * The slack is a millionth of a millionth of the numbers compared: a
 * thousand times the computer's rounding, and far less than any difference
 * a learner types. A fixed share of a billionth would be too much for big
 * exact answers: 17,179,869,184 bytes (16 GiB) would take anything within
 * 17 of it.
 */
function slack(a: number, b: number): number {
  return 1e-12 * Math.max(Math.abs(a), Math.abs(b))
}

/** Whether a number counts as right: inside the tolerance, edges included. */
export function withinTolerance(number: number, item: EstimateItem): boolean {
  return (
    Math.abs(number - item.answer) <=
    allowance(item) + slack(number, item.answer)
  )
}

/** The lowest and highest numbers that count as right. */
export function acceptedRange(item: EstimateItem): [number, number] {
  return [item.answer - allowance(item), item.answer + allowance(item)]
}

/**
 * How far off a number is, as a share of the answer: 0.22 for 22% high,
 * -0.1 for 10% low. Null when the answer is 0, which has no shares.
 */
export function relativeError(number: number, answer: number): number | null {
  return answer === 0 ? null : (number - answer) / Math.abs(answer)
}

/**
 * How near a typed number must be to a mistake's value to be taken for it:
 * half a percent, which allows for rounding along the way but not for a
 * different slip. A wrong claim about what the learner did would mislead.
 */
export const MISTAKE_MATCH = 0.005

/** The known mistake a typed number matches, the nearest if two do, or null. */
export function matchingMistake(
  number: number,
  mistakes: EstimateMistake[],
): EstimateMistake | null {
  let nearest: EstimateMistake | null = null
  for (const mistake of mistakes) {
    const gap = Math.abs(number - mistake.value)
    const near =
      gap <=
      MISTAKE_MATCH * Math.abs(mistake.value) + slack(number, mistake.value)
    if (near && (!nearest || gap < Math.abs(number - nearest.value))) {
      nearest = mistake
    }
  }
  return nearest
}

/** How many decimal places a number is written with: 27.5 has 1. */
function decimalsOf(number: number): number {
  const [, decimals = ''] = String(number).split('.')
  return String(number).includes('e') ? 10 : decimals.length
}

/** A number as the page shows it, with commas between thousands: 1,916. */
export function formatNumber(number: number): string {
  return number.toLocaleString('en-US', { maximumFractionDigits: 10 })
}

/**
 * A number worked out from the answer (a range's edge, a gap), shown to two
 * places more than the answer has, so 87.6 less 10% is 78.84, not the
 * computer's 78.83999999999999.
 */
export function formatNear(number: number, answer: number): string {
  return number.toLocaleString('en-US', {
    maximumFractionDigits: Math.min(10, decimalsOf(answer) + 2),
  })
}

/** A number with its unit: "28 core licences", or "20%" for a percentage. */
export function withUnit(number: string, unit: string): string {
  return unit.startsWith('%') ? `${number}${unit}` : `${number} ${unit}`
}

/** An estimate as it's asked today, and which of its variants that is. */
export type AskedEstimate = {
  item: EstimateItem
  /** The variant's id, or null for the item's own numbers. */
  variant: string | null
}

/** A whole number for a calendar day ("2026-12-06"): days since 1970. */
function dayNumber(day: string): number {
  const [year = 1970, month = 1, date = 1] = day.split('-').map(Number)
  return Math.round(Date.UTC(year, month - 1, date) / 86_400_000)
}

/** A small number from an id, so items don't all change numbers in step. */
function offsetOf(id: string): number {
  let sum = 0
  for (const letter of id) sum += letter.codePointAt(0) ?? 0
  return sum
}

/**
 * The estimate with the numbers it's asked with on `day` (ADR-0024, amended
 * 2026-12-06). A typed number can be remembered, so an item may hold
 * variants, the same sum with other numbers, and takes them in turn, a day
 * each: a review on another day asks for the working again, not the number.
 * Within one day the numbers stay put, so trying again after a miss is the
 * same question, with the explanation just read.
 *
 * The turn comes from the calendar and not from the learner's history, so
 * it needs nothing loaded and is the same on every device. The price: a
 * review exactly a whole cycle of days after the last meets the same
 * numbers again.
 *
 * Nothing is worked out here. The validator has proved each variant's
 * answer and mistakes from the item's workings, or from the variant's own
 * where it states them.
 */
export function estimateOnDay(item: EstimateItem, day: string): AskedEstimate {
  return estimateAtTurn(item, turnOnDay(item, day))
}

/**
 * Which of an item's sets of numbers is asked on `day`, counted from 0 (the
 * item's own numbers). An item without variants has one set, so always 0.
 */
export function turnOnDay(item: EstimateItem, day: string): number {
  const sets = (item.variants?.length ?? 0) + 1
  return (dayNumber(day) + offsetOf(item.id)) % sets
}

/**
 * The estimate with one of its sets of numbers: turn 0 is the item's own,
 * turn 1 its first variant, and so on, going round again after the last.
 * "Another one" (ADR-0024, amended 2026-12-07) asks for the turn after the
 * one on screen, so it is never the same numbers twice running.
 */
export function estimateAtTurn(
  item: EstimateItem,
  turnAsked: number,
): AskedEstimate {
  const variants = item.variants ?? []
  const turn = turnAsked % (variants.length + 1)
  // Turn 0 is the item's own numbers.
  const variant = variants[turn - 1]
  if (!variant) return { item, variant: null }
  return {
    variant: variant.id,
    item: {
      ...item,
      prompt: variant.prompt,
      given: variant.given,
      answer: variant.answer,
      // A variant states its own working only when the item's is written
      // for the item's own numbers ("128 + 32 + 16 + 4").
      working: variant.working ?? item.working,
      explanation: variant.explanation,
      mistakes: item.mistakes.map((mistake, index) => ({
        ...mistake,
        value: variant.mistakes[index]?.value ?? mistake.value,
        why: variant.mistakes[index]?.why ?? mistake.why,
        working: variant.mistakes[index]?.working ?? mistake.working,
      })),
    },
  }
}
