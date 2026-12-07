// The sums behind the vector-projection figure, kept apart from the drawing
// so they can be tested as plain arithmetic. A vector here is a pair,
// [along, up], like the lesson's `np.array([2.0, 3.0])`.

export type Vector = readonly [number, number]

/** The dot product: multiply the matching entries and add. */
export function dot(v: Vector, w: Vector): number {
  return v[0] * w[0] + v[1] * w[1]
}

export type Projection = {
  /** `v @ w`. */
  vDotW: number
  /** `w @ w`: the length of `w`, squared. */
  wDotW: number
  /** How many copies of `w` the shadow is: `(v @ w) / (w @ w)`. */
  copies: number
  /** The shadow of `v` on the line through `w`. */
  shadow: Vector
  /** What is left of `v` once its shadow is taken away. */
  rest: Vector
}

/**
 * The lesson's formula, `(v @ w) / (w @ w) * w`, with each piece kept so the
 * figure can show it. The zero vector has no direction, so there is no line
 * to cast a shadow on: for `w = [0, 0]` the answer is null.
 */
export function project(v: Vector, w: Vector): Projection | null {
  const wDotW = dot(w, w)
  if (wDotW === 0) return null
  const vDotW = dot(v, w)
  const copies = vDotW / wDotW
  const shadow: Vector = [copies * w[0], copies * w[1]]
  return {
    vDotW,
    wDotW,
    copies,
    shadow,
    rest: [v[0] - shadow[0], v[1] - shadow[1]],
  }
}

/**
 * A number as the figure prints it: at most two decimal places, no trailing
 * zeros, and never "-0" (a shadow of -0 would look like a mistake).
 */
export function tidy(value: number): string {
  const rounded = Math.round(value * 100) / 100
  return String(rounded === 0 ? 0 : rounded)
}

/** "[2, 0]": a vector as the lesson writes one in its text. */
export function show(v: Vector): string {
  return `[${tidy(v[0])}, ${tidy(v[1])}]`
}
