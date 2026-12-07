import { useId, useState } from 'react'
import { SECONDARY_BUTTON } from '../components/styles.ts'
import {
  behaviour,
  BOTTOM,
  coordinate,
  f,
  height,
  path,
  START,
  yFactor,
} from './descent.ts'

/**
 * Gradient descent on the lesson's bowl, seen from above, with the learning
 * rate to change and the steps to take one at a time. Shown in "Gradient
 * descent in many dimensions". The bowl, the start and the rates are the
 * lesson's: f(x, y) = (x - 3)² + 2(y + 1)², from (0, 0), and its four rates
 * 0.01, 0.1, 0.4 and 0.6 are all on the slider.
 *
 * The picture is a contour map, like the height lines on a walking map:
 * every point on one ring is at the same height. Each ring is labelled with
 * its height, and what the run is doing is also said in words underneath.
 */

/** The most steps a run may take, so the table under it stays a sane length. */
const MOST_STEPS = 200

// The map, in the SVG's own units. It shows x from -2 to 8 and y from -5 to 3.
const WIDTH = 360
const HEIGHT = 292
const LEFT = 30
const TOP = 8
const UNIT = 32 // one unit of x or y
const X_FROM = -2
const X_TO = 8
const Y_FROM = -5
const Y_TO = 3
const RIGHT = LEFT + (X_TO - X_FROM) * UNIT
const FLOOR = TOP + (Y_TO - Y_FROM) * UNIT

const toX = (x: number) => LEFT + (x - X_FROM) * UNIT
const toY = (y: number) => TOP + (Y_TO - y) * UNIT // the page's y grows downwards

/**
 * The heights the rings are drawn at. 11 is the ring the start is on. The
 * points where f is `level` make an ellipse: √level wide each way from the
 * bottom, and √(level / 2) tall, because the y term counts double.
 */
const LEVELS = [1, 4, 11, 22]

/** A point far outside the map is drawn just outside it: the clip hides it. */
const within = (value: number) => Math.min(1e4, Math.max(-1e4, value))

const WORDS = {
  crawls: 'It crawls.',
  arrives: 'It arrives.',
  bounces: 'It bounces between the same two points for ever.',
  diverges: 'Every step lands further out. It diverges.',
}

/** What one step does to y, the steeper direction, in the lesson's terms. */
function explain(rate: number): string {
  const factor = yFactor(rate)
  const size = Math.round(Math.abs(factor) * 100) / 100
  if (factor > 0) {
    return `Each step leaves y at ${size} of its distance from the bottom.`
  }
  if (factor === 0) return 'One step puts y exactly on the bottom.'
  if (size === 1) {
    return 'Each step carries y across the valley floor and exactly as far up the other side.'
  }
  return `Each step carries y across the valley floor and ${size} times as far up the other side.`
}

export default function GradientDescent() {
  // The rate is kept in whole hundredths, so the slider can't drift to
  // 0.30000000000000004.
  const [hundredths, setHundredths] = useState(10)
  const [steps, setSteps] = useState(0)
  const rateId = useId()
  // An id for the clipping shape, made of letters and digits only.
  const clipId = `descent-map-${useId().replace(/[^a-zA-Z0-9]/g, '')}`

  const rate = hundredths / 100
  const points = path(rate, steps)
  const here = points[steps]
  const kind = behaviour(rate)
  const onMap =
    here[0] >= X_FROM && here[0] <= X_TO && here[1] >= Y_FROM && here[1] <= Y_TO

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        <label htmlFor={rateId} className="flex items-center gap-2">
          Learning rate
          <input
            id={rateId}
            type="range"
            min={1}
            max={60}
            step={1}
            value={hundredths}
            onChange={(event) => {
              // A new rate is a new run, from the start.
              setHundredths(Number(event.target.value))
              setSteps(0)
            }}
            aria-valuetext={String(rate)}
            className="accent-ink"
          />
          <span className="w-9 tabular-nums">{rate}</span>
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSteps(Math.min(MOST_STEPS, steps + 1))}
            disabled={steps >= MOST_STEPS}
            className={SECONDARY_BUTTON}
          >
            Step
          </button>
          <button
            type="button"
            onClick={() => setSteps(Math.min(MOST_STEPS, steps + 20))}
            disabled={steps >= MOST_STEPS}
            className={SECONDARY_BUTTON}
          >
            20 steps
          </button>
          <button
            type="button"
            onClick={() => setSteps(0)}
            disabled={steps === 0}
            className={SECONDARY_BUTTON}
          >
            Reset
          </button>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        aria-hidden="true"
        className="mx-auto h-auto w-full max-w-[480px]"
      >
        <defs>
          <clipPath id={clipId}>
            <rect x={LEFT} y={TOP} width={RIGHT - LEFT} height={FLOOR - TOP} />
          </clipPath>
        </defs>

        {/* The scale: a few numbers along the bottom and up the side. */}
        {[0, 3, 6].map((x) => (
          <text
            key={x}
            x={toX(x)}
            y={FLOOR + 16}
            textAnchor="middle"
            className="fill-muted text-[12px] tabular-nums"
          >
            {x === 0 ? 'x = 0' : x}
          </text>
        ))}
        {[2, -1, -4].map((y) => (
          <text
            key={y}
            x={LEFT - 6}
            y={toY(y) + 4}
            textAnchor="end"
            className="fill-muted text-[12px] tabular-nums"
          >
            {y}
          </text>
        ))}

        <g clipPath={`url(#${clipId})`}>
          {/* The rings: each one is every point at one height. */}
          {LEVELS.map((level) => (
            <ellipse
              key={level}
              cx={toX(BOTTOM[0])}
              cy={toY(BOTTOM[1])}
              rx={Math.sqrt(level) * UNIT}
              ry={Math.sqrt(level / 2) * UNIT}
              className="fill-none stroke-line-strong"
            />
          ))}
          {/* Each ring's height, where the ring crosses the line to the
              right of the bottom: the side the path doesn't come from. A
              patch of card behind it keeps the number readable. */}
          {LEVELS.map((level) => {
            const x = toX(BOTTOM[0] + Math.sqrt(level))
            const y = toY(BOTTOM[1])
            return (
              <g key={level}>
                <rect
                  x={x - 10}
                  y={y - 8}
                  width="20"
                  height="16"
                  className="fill-card"
                />
                <text
                  x={x}
                  y={y + 4}
                  textAnchor="middle"
                  className="fill-muted text-[12px] tabular-nums"
                >
                  {level}
                </text>
              </g>
            )
          })}

          {/* The bottom of the bowl: a cross. */}
          <path
            d={`M${toX(BOTTOM[0]) - 6} ${toY(BOTTOM[1])} h12 M${toX(BOTTOM[0])} ${toY(BOTTOM[1]) - 6} v12`}
            className="stroke-ink"
            strokeWidth="2"
          />

          {/* The path so far: a line through every point, and a dot on each. */}
          <path
            d={points
              .map(
                ([x, y], index) =>
                  `${index === 0 ? 'M' : 'L'}${within(toX(x))} ${within(toY(y))}`,
              )
              .join(' ')}
            className="fill-none stroke-series-1"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {points.map(([x, y], index) => (
            <circle
              key={index}
              cx={within(toX(x))}
              cy={within(toY(y))}
              r={index === steps ? 5.5 : 3}
              className="fill-series-1 stroke-card"
              strokeWidth={index === steps ? 2 : 1}
            />
          ))}
        </g>

        <rect
          x={LEFT}
          y={TOP}
          width={RIGHT - LEFT}
          height={FLOOR - TOP}
          className="fill-none stroke-line-strong"
        />
        <text
          x={toX(START[0]) - 8}
          y={toY(START[1]) - 8}
          textAnchor="end"
          className="fill-ink text-[12px]"
        >
          start
        </text>
        <text
          x={toX(BOTTOM[0]) + 8}
          y={toY(BOTTOM[1]) - 10}
          className="fill-ink text-[12px]"
        >
          bottom
        </text>
      </svg>

      {/* The run in words, read out after each step. */}
      <div className="space-y-1 text-sm" aria-live="polite">
        <p className="tabular-nums">
          <strong>
            Rate {rate}, after {steps} {steps === 1 ? 'step' : 'steps'}:
          </strong>{' '}
          the point is at ({coordinate(here[0])}, {coordinate(here[1])}) and the
          height is {height(f(here))}.{!onMap && ' It has left the picture.'}
        </p>
        <p>
          {explain(rate)} <strong>{WORDS[kind]}</strong>
        </p>
      </div>

      <details className="text-sm">
        <summary className="cursor-pointer text-muted">Show as a table</summary>
        <table className="mt-2">
          <thead>
            <tr>
              <th scope="col">Step</th>
              <th scope="col">x</th>
              <th scope="col">y</th>
              <th scope="col">Height</th>
            </tr>
          </thead>
          <tbody>
            {points.map((point, index) => (
              <tr key={index}>
                <td className="tabular-nums">{index}</td>
                <td className="tabular-nums">{coordinate(point[0])}</td>
                <td className="tabular-nums">{coordinate(point[1])}</td>
                <td className="tabular-nums">{height(f(point))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  )
}
