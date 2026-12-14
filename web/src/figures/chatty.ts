// The sums behind the chatty-calls figure, kept apart from the drawing so
// they can be tested as plain arithmetic. "The fallacies of distributed
// computing": calls made one after another each pay their crossings of the
// link, and one call for all of them pays its crossings once.

/** Seconds spent waiting on the link: calls × crossings × round trip. */
export function waitSeconds(
  calls: number,
  roundTripMs: number,
  crossings: number,
): number {
  return (calls * crossings * roundTripMs) / 1000
}

/** "48.0 s", or "0.16 s" for under a second: as fine as a reader needs. */
export function seconds(value: number): string {
  if (value < 1) return `${Number(value.toFixed(2))} s`
  return `${value.toFixed(1)} s`
}
