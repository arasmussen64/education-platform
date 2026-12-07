import { type PointerEvent, useId, useRef, useState } from 'react'
import { project, show, tidy, type Vector } from './projection.ts'

/**
 * Two arrows on a grid, `v` and `w`, and the shadow `v` casts on the line
 * through `w`: its projection. Shown in "Vectors, dot products and
 * projection", and opens on the lesson's own example, v = [2, 3] onto
 * w = [4, 0].
 *
 * Either arrow can be dragged by its tip, and every entry also has a slider,
 * so the figure works from the keyboard and for a screen reader. Each arrow
 * is named at its tip as well as coloured, and the sums are written out
 * underneath.
 */

/** Entries run from -4 to 4, so every shadow stays inside the grid. */
const MOST = 4

// The grid, in the SVG's own units: 5 units each way from the origin.
const SIZE = 360
const UNIT = 34
const CENTRE = SIZE / 2
const EDGE = 5

const toX = (along: number) => CENTRE + along * UNIT
const toY = (up: number) => CENTRE - up * UNIT // the page's y grows downwards

/** An arrow from the origin to `to`, with its head drawn by hand. */
function Arrow({
  to,
  className,
  width,
}: {
  to: Vector
  className: string
  width: number
}) {
  const length = Math.hypot(to[0], to[1])
  if (length === 0) return null
  // A unit vector along the arrow, and one across it, in page units.
  const along = [to[0] / length, -to[1] / length]
  const across = [-along[1], along[0]]
  const tipX = toX(to[0])
  const tipY = toY(to[1])
  const head = 11
  const baseX = tipX - along[0] * head
  const baseY = tipY - along[1] * head
  return (
    <g className={className}>
      <path
        d={`M${CENTRE} ${CENTRE} L${baseX} ${baseY}`}
        strokeWidth={width}
        fill="none"
      />
      <path
        d={`M${tipX} ${tipY} L${baseX + across[0] * 5} ${baseY + across[1] * 5} L${baseX - across[0] * 5} ${baseY - across[1] * 5} z`}
        stroke="none"
      />
    </g>
  )
}

/** One entry's slider. */
function Entry({
  label,
  value,
  onChange,
}: {
  label: string
  value: number
  onChange: (value: number) => void
}) {
  const id = useId()
  return (
    <label htmlFor={id} className="flex items-center gap-2">
      <span className="w-14">{label}</span>
      <input
        id={id}
        type="range"
        min={-MOST}
        max={MOST}
        step={1}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="w-28 accent-ink"
      />
      <span className="w-5 text-right tabular-nums">{value}</span>
    </label>
  )
}

export default function VectorProjection() {
  const [v, setV] = useState<Vector>([2, 3])
  const [w, setW] = useState<Vector>([4, 0])
  const drawing = useRef<SVGSVGElement>(null)

  const result = project(v, w)

  /** Moves an arrow's tip to the grid point nearest the pointer. */
  function drag(event: PointerEvent, set: (to: Vector) => void) {
    // Only while the tip is held (pointerdown captured the pointer).
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
    const box = drawing.current?.getBoundingClientRect()
    if (!box || box.width === 0) return
    const scale = SIZE / box.width
    const along = ((event.clientX - box.left) * scale - CENTRE) / UNIT
    const up = (CENTRE - (event.clientY - box.top) * scale) / UNIT
    const clamp = (value: number) =>
      Math.min(MOST, Math.max(-MOST, Math.round(value)))
    set([clamp(along), clamp(up)])
  }

  /** The part of an arrow's tip that takes the pointer: bigger than it looks. */
  function grip(at: Vector, set: (to: Vector) => void) {
    return (
      <circle
        cx={toX(at[0])}
        cy={toY(at[1])}
        r="20"
        // Only the tip stops the page scrolling under a finger, so the rest
        // of the picture can still be swiped past on a phone.
        className="cursor-grab touch-none fill-transparent"
        onPointerDown={(event) =>
          event.currentTarget.setPointerCapture(event.pointerId)
        }
        onPointerMove={(event) => drag(event, set)}
      />
    )
  }

  /**
   * A name beside an arrow's tip: a little further out along the arrow, and
   * off to the side away from the other arrow, so no line runs through it.
   */
  function name(at: Vector, other: Vector, text: string) {
    const length = Math.hypot(at[0], at[1]) || 1
    const along = [at[0] / length, at[1] / length]
    // Which side the other arrow is on: the sign of this "cross product".
    const side = at[0] * other[1] - at[1] * other[0] >= 0 ? 1 : -1
    const across = [along[1] * side, -along[0] * side]
    return (
      <text
        x={toX(at[0]) + along[0] * 6 + across[0] * 21}
        y={toY(at[1]) - along[1] * 6 - across[1] * 21 + 5}
        textAnchor="middle"
        className="fill-ink font-mono text-[15px] font-semibold"
      >
        {text}
      </text>
    )
  }

  // The shadow's name sits beside its middle, on the side away from v.
  let shadowName = null
  if (result && Math.hypot(...result.shadow) >= 1) {
    const [sx, sy] = result.shadow
    const wLength = Math.hypot(w[0], w[1])
    // Which side of w's line v is on: the sign of this "cross product".
    const side = w[0] * v[1] - w[1] * v[0] >= 0 ? -1 : 1
    const across = [(-w[1] / wLength) * side, (w[0] / wLength) * side]
    shadowName = (
      <text
        x={toX(sx / 2 + across[0] * 0.55)}
        y={toY(sy / 2 + across[1] * 0.55) + 4}
        textAnchor="middle"
        className="fill-ink text-[13px]"
      >
        shadow
      </text>
    )
  }

  const lines = Array.from({ length: 2 * EDGE + 1 }, (_, i) => i - EDGE)

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm min-[420px]:grid-cols-2">
        <Entry
          label="v along"
          value={v[0]}
          onChange={(along) => setV([along, v[1]])}
        />
        <Entry
          label="w along"
          value={w[0]}
          onChange={(along) => setW([along, w[1]])}
        />
        <Entry label="v up" value={v[1]} onChange={(up) => setV([v[0], up])} />
        <Entry label="w up" value={w[1]} onChange={(up) => setW([w[0], up])} />
      </div>

      <svg
        ref={drawing}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        aria-hidden="true"
        className="mx-auto h-auto w-full max-w-[400px]"
      >
        {/* The grid, one line for each whole number, and the two axes. */}
        {lines.map((at) => (
          <g key={at} className={at === 0 ? 'stroke-muted' : 'stroke-line'}>
            <path d={`M${toX(at)} ${toY(EDGE)} V${toY(-EDGE)}`} />
            <path d={`M${toX(-EDGE)} ${toY(at)} H${toX(EDGE)}`} />
          </g>
        ))}

        {result && (
          <>
            {/* The whole line through w, which the shadow falls on. */}
            <path
              d={`M${toX(-w[0] * 10)} ${toY(-w[1] * 10)} L${toX(w[0] * 10)} ${toY(w[1] * 10)}`}
              className="stroke-muted"
              strokeDasharray="2 4"
            />
            {/* The shadow: a thick bar under the arrows. */}
            <path
              d={`M${CENTRE} ${CENTRE} L${toX(result.shadow[0])} ${toY(result.shadow[1])}`}
              className="stroke-series-3"
              strokeWidth="7"
              strokeLinecap="round"
            />
            {/* From v's tip straight down onto the line: what is left over. */}
            <path
              d={`M${toX(v[0])} ${toY(v[1])} L${toX(result.shadow[0])} ${toY(result.shadow[1])}`}
              className="stroke-ink"
              strokeDasharray="5 4"
            />
          </>
        )}

        <Arrow to={w} width={2.5} className="fill-series-2 stroke-series-2" />
        <Arrow to={v} width={2.5} className="fill-series-1 stroke-series-1" />
        {/* A ring round each tip, to show where to take hold. */}
        <circle
          cx={toX(w[0])}
          cy={toY(w[1])}
          r="11"
          className="fill-none stroke-muted"
        />
        <circle
          cx={toX(v[0])}
          cy={toY(v[1])}
          r="11"
          className="fill-none stroke-muted"
        />
        {shadowName}
        {name(w, v, 'w')}
        {name(v, w, 'v')}
        {grip(w, setW)}
        {grip(v, setV)}
      </svg>

      {/* The picture in words and sums, read out when it changes. */}
      <div className="space-y-1 text-sm" aria-live="polite">
        <p>
          <strong>
            v = {show(v)}, w = {show(w)}.
          </strong>{' '}
          v @ w = {v[0]} × {w[0]} + {v[1]} × {w[1]} ={' '}
          {tidy(v[0] * w[0] + v[1] * w[1])}
          {result && `, ${sign(result.vDotW)}`}.
        </p>
        {result ? (
          <p>
            The shadow is {tidy(result.vDotW)} / {tidy(result.wDotW)} ={' '}
            {tidy(result.copies)} {result.copies === 1 ? 'copy' : 'copies'} of
            w: {show(result.shadow)}. What is left of v, {show(result.rest)}, is
            perpendicular to w.
          </p>
        ) : (
          <p>
            w is the zero vector. It has no direction, so there is no line for a
            shadow to fall on.
          </p>
        )}
      </div>
    </div>
  )
}

/** What the dot product's sign says, in the lesson's words. */
function sign(dotProduct: number): string {
  if (dotProduct > 0) return 'positive: they point broadly the same way'
  if (dotProduct < 0) return 'negative: they point broadly opposite ways'
  return 'zero: no part of v lies along w'
}
