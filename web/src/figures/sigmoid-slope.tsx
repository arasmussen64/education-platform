/**
 * The sigmoid and its slope at three inputs: steepest in the middle (0.25
 * at 0) and almost flat at both ends (0.000045 at 10 and at -10), where it
 * is saturated. Shown in "Derivatives".
 *
 * Drawn as the curve with a short tangent line at each of the lesson's
 * three inputs, because "the derivative is the slope there" is a claim
 * about a line touching a curve: the tangent at 0 visibly climbs and the
 * ones at the ends lie flat. The curve is worked out from the formula, not
 * traced.
 */

const sigmoid = (x: number) => 1 / (1 + Math.exp(-x))
/** The sigmoid's derivative: s * (1 - s). */
const slopeAt = (x: number) => sigmoid(x) * (1 - sigmoid(x))

const LEFT = 30
const RIGHT = 342
const TOP = 22
const BASE = 142

/** A little past -10 and 10 each way, so the end tangents have room. */
const px = (x: number) => LEFT + ((x + 12) / 24) * (RIGHT - LEFT)
const py = (s: number) => BASE - s * (BASE - TOP)

/** A short piece of the tangent at `x`, `reach` inputs to each side. */
function tangent(x: number, reach: number) {
  const s = sigmoid(x)
  const rise = slopeAt(x) * reach
  return `M${px(x - reach)} ${py(s - rise)} L${px(x + reach)} ${py(s + rise)}`
}

const TICK = 'fill-muted text-[11px] tabular-nums'
const NOTE = 'fill-ink text-[12px]'

export default function SigmoidSlope() {
  const curve: string[] = []
  for (let x = -12; x <= 12.001; x += 0.25) {
    curve.push(`${px(x).toFixed(1)} ${py(sigmoid(x)).toFixed(1)}`)
  }
  return (
    <svg
      viewBox="0 0 360 180"
      aria-hidden="true"
      className="mx-auto h-auto w-full max-w-[440px]"
    >
      {/* The sigmoid's value, up the side: it stays between 0 and 1. */}
      {[0, 0.5, 1].map((s) => (
        <g key={s}>
          <path
            d={`M${LEFT} ${py(s)} H${RIGHT}`}
            className={s === 0 ? 'stroke-line-strong' : 'stroke-line'}
          />
          <text x={LEFT - 6} y={py(s) + 4} textAnchor="end" className={TICK}>
            {s}
          </text>
        </g>
      ))}
      {/* The input, along the bottom. */}
      {[-10, -5, 0, 5, 10].map((x) => (
        <text
          key={x}
          x={px(x)}
          y={BASE + 16}
          textAnchor="middle"
          className={TICK}
        >
          {x}
        </text>
      ))}
      <text x={px(0)} y={BASE + 32} textAnchor="middle" className={TICK}>
        input (the score)
      </text>

      <path
        d={`M${curve.join(' L')}`}
        className="fill-none stroke-series-1"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* A tangent and a dot at each of the lesson's three inputs. */}
      <path d={tangent(0, 1.3)} className="stroke-ink" strokeWidth="1.5" />
      <path d={tangent(-10, 1.2)} className="stroke-ink" strokeWidth="1.5" />
      <path d={tangent(10, 1.2)} className="stroke-ink" strokeWidth="1.5" />
      {[-10, 0, 10].map((x) => (
        <circle
          key={x}
          cx={px(x)}
          cy={py(sigmoid(x))}
          r="4"
          className="fill-ink stroke-card"
          strokeWidth="1.5"
        />
      ))}

      <text x={px(0) + 14} y={py(0.34)} className={NOTE}>
        at 0: slope 0.25,
      </text>
      <text x={px(0) + 14} y={py(0.34) + 15} className={NOTE}>
        the steepest it gets
      </text>
      <text x={RIGHT} y={py(0.66)} textAnchor="end" className={NOTE}>
        at 10: slope 0.000045,
      </text>
      <text x={RIGHT} y={py(0.66) + 15} textAnchor="end" className={NOTE}>
        nearly flat
      </text>
      <text x={LEFT + 6} y={py(0.36)} className={NOTE}>
        at -10: slope
      </text>
      <text x={LEFT + 6} y={py(0.36) + 15} className={NOTE}>
        0.000045 too,
      </text>
      <text x={LEFT + 6} y={py(0.36) + 30} className={NOTE}>
        nearly flat
      </text>
    </svg>
  )
}
