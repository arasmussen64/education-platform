// The sums behind the autoscale-lag figure, kept apart from the drawing so
// they can be tested as plain arithmetic. "Capacity": the load climbs
// steadily, by a share of the trigger level each minute; the autoscaler sees
// it cross its target and new servers serve some minutes later. Until then
// the old fleet carries all of it.

/**
 * How busy the old fleet is, as a percentage of what it can do, just
 * before the new servers serve: the target × (1 + climb × delay ÷ 100).
 * A 90% target, climbing 5% of it a minute, help 7 minutes away: 121.5.
 */
export function busiestBeforeHelp(
  target: number,
  climbPerMinute: number,
  delayMinutes: number,
): number {
  return target * (1 + (climbPerMinute * delayMinutes) / 100)
}

/**
 * The highest target that keeps the old fleet at or under 100% until the
 * new servers serve: 100 ÷ (1 + climb × delay ÷ 100). 74.07 for a climb of
 * 5% a minute and a delay of 7 minutes.
 */
export function highestSafeTarget(
  climbPerMinute: number,
  delayMinutes: number,
): number {
  return 100 / (1 + (climbPerMinute * delayMinutes) / 100)
}

/** Minutes into the chart when the load crosses the target. */
export const CROSSES_AT = 4

/** The load at minute t, as a percentage of what the old fleet can do. */
export function loadAt(
  t: number,
  target: number,
  climbPerMinute: number,
): number {
  return target * (1 + (climbPerMinute * (t - CROSSES_AT)) / 100)
}

/**
 * What the fleet can do at minute t, as a percentage of the old fleet:
 * 100 until the new servers serve, then half as much again.
 */
export function capacityAt(t: number, delayMinutes: number): number {
  return t < CROSSES_AT + delayMinutes ? 100 : 150
}

/** "121.5%": one decimal place, none when it is whole. */
export function percent(value: number): string {
  const rounded = Math.round(value * 10) / 10
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)}%`
}
