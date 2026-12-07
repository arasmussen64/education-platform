// The sums behind the gradient-descent figure, kept apart from the drawing so
// they can be tested as plain arithmetic. The function, the start and the
// update line are the ones in "Gradient descent in many dimensions":
//
//     f(x, y) = (x - 3)² + 2(y + 1)²        lowest at (3, -1), where it is 0
//     p = p - rate * grad(p)                from p = (0, 0)

export type Point = readonly [number, number]

/** Where every run starts, and where the bowl is lowest. */
export const START: Point = [0, 0]
export const BOTTOM: Point = [3, -1]

/** The bowl's height at a point: the "loss". */
export function f([x, y]: Point): number {
  return (x - 3) ** 2 + 2 * (y + 1) ** 2
}

/** The two slopes at a point: how fast f rises along x, and along y. */
export function grad([x, y]: Point): Point {
  return [2 * (x - 3), 4 * (y + 1)]
}

/** One step of descent: against the gradient, scaled by the rate. */
export function step(p: Point, rate: number): Point {
  const [gx, gy] = grad(p)
  return [p[0] - rate * gx, p[1] - rate * gy]
}

/** The start and every point after it, `steps` steps long. */
export function path(rate: number, steps: number): Point[] {
  const points = [START]
  for (let i = 0; i < steps; i++) {
    points.push(step(points[i], rate))
  }
  return points
}

/**
 * What one step does to y's distance from the bottom: multiplies it by this.
 * The y slope is 4(y + 1), so a step moves y by `4 * rate` times its
 * distance, leaving `1 - 4 * rate` of it. Below zero, the step has crossed
 * the valley floor; below -1, it has landed further away than it began.
 *
 * (x's distance is multiplied by `1 - 2 * rate`. y's slope is the steeper
 * one, so y is the direction that goes wrong first.)
 */
export function yFactor(rate: number): number {
  return 1 - 4 * rate
}

export type Behaviour = 'crawls' | 'arrives' | 'bounces' | 'diverges'

/**
 * Which of the lesson's cases a rate is in, worked out from the sums and not
 * from the picture.
 *
 * - diverges: each step leaves y further from the bottom than before.
 * - bounces: each step leaves y exactly as far away, on the other side.
 * - crawls: after the lesson's 20 steps, more than a hundredth of the
 *   starting height (11) is still left. The lesson's 0.01 leaves 4.4, and
 *   its 0.1 leaves 0.0012.
 * - arrives: everything else.
 */
export function behaviour(rate: number): Behaviour {
  const factor = yFactor(rate)
  // Rates are whole hundredths, so compare with a little slack: 1 - 4 × 0.5
  // is exactly -1, but the slack keeps a rounding slip from mattering.
  if (factor < -1 - 1e-9) return 'diverges'
  if (factor < -1 + 1e-9) return 'bounces'
  if (f(path(rate, 20)[20]) > f(START) / 100) return 'crawls'
  return 'arrives'
}

/**
 * A height as the figure prints it: four decimal places like the lesson's
 * `round(..., 4)` while it is small, whole numbers with commas once it's big.
 */
export function height(value: number): string {
  if (value >= 1000) return Math.round(value).toLocaleString('en-US')
  return String(Math.round(value * 10000) / 10000)
}

/** A coordinate as the figure prints it: three decimal places, like `np.round(p, 3)`. */
export function coordinate(value: number): string {
  if (Math.abs(value) >= 1000) return Math.round(value).toLocaleString('en-US')
  const rounded = Math.round(value * 1000) / 1000
  return String(rounded === 0 ? 0 : rounded)
}
