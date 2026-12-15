/**
 * The sums behind "ntp-exchange": one NTP exchange between a client and a
 * server whose clock is ahead, worked from the four timestamps the way
 * RFC 5905 (section 8) and chrony work them. Every time is in milliseconds.
 *
 * The lesson's example: the client sends at 1000 by its own clock, the
 * server's clock is 480 ms ahead, it answers 2 ms after the request
 * arrives, and the trip out takes 50 ms while the trip back takes 10.
 */

/** T1: when the client sends, by its own clock. */
export const SENT = 1000
/** How far the server's clock really is ahead of the client's. */
export const TRUE_OFFSET = 480
/** How long the server takes to answer. */
export const SERVER_TIME = 2
/** The sliders' range for each one-way delay. */
export const MIN_DELAY = 0
export const MAX_DELAY = 100

export type Exchange = {
  t1: number
  t2: number
  t3: number
  t4: number
  /** The round trip, less the server's own time: (T4 − T1) − (T3 − T2). */
  delay: number
  /** What NTP says the offset is: ((T2 − T1) + (T3 − T4)) / 2. */
  measured: number
  /** How wrong that is: measured − true, which is (out − back) / 2. */
  error: number
  /** The most it can be wrong: half the round trip. */
  bound: number
}

/** One exchange with the trip out and the trip back taking these long. */
export function exchange(out: number, back: number): Exchange {
  const t1 = SENT
  // The server stamps by its own clock, which is TRUE_OFFSET ahead.
  const t2 = t1 + out + TRUE_OFFSET
  const t3 = t2 + SERVER_TIME
  // Back on the client's clock.
  const t4 = t3 - TRUE_OFFSET + back
  const delay = t4 - t1 - (t3 - t2)
  const measured = (t2 - t1 + (t3 - t4)) / 2
  return {
    t1,
    t2,
    t3,
    t4,
    delay,
    measured,
    error: measured - TRUE_OFFSET,
    bound: delay / 2,
  }
}
