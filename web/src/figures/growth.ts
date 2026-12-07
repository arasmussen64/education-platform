// The sums behind the compound-growth figure, kept apart from the drawing
// so they can be tested as plain arithmetic.

/** What `start` is worth after `years` at `rate` (0.07 is 7%), compounded yearly. */
export function compound(start: number, rate: number, years: number): number {
  return start * (1 + rate) ** years
}

/** The same with simple interest: the rate is paid on the start only. */
export function simple(start: number, rate: number, years: number): number {
  return start * (1 + rate * years)
}

/** A round number at or above `value`, for the top of a chart's scale. */
export function niceCeiling(value: number): number {
  const power = 10 ** Math.floor(Math.log10(value))
  for (const step of [1, 2, 2.5, 5, 10]) {
    if (step * power >= value) return step * power
  }
  return 10 * power
}

/** "$7,612": whole dollars, which is as fine as a chart can show. */
export function dollars(amount: number): string {
  return `$${Math.round(amount).toLocaleString('en-US')}`
}
