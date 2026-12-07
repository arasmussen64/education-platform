/**
 * Drawdown on a price line: the lesson's six prices, the running peak above
 * them, and the two falls measured from it, 25% and 20%. Shown in "Risk:
 * volatility and drawdown".
 *
 * "How far below the highest price so far" is a distance on a chart, and a
 * loop that keeps `peak` is hard to see in the mind. So the running peak is
 * a stepped dashed line over the prices and each fall is a measured gap
 * down from it. The deepest gap is the maximum drawdown, and it isn't the
 * one from the highest price, which is the point of the lesson's example.
 *
 * Two lines: the price is the first chart colour and solid, the running
 * peak is ink and dashed, and both are named in a key, so neither is told
 * by colour alone. Six points, so every price is written beside its dot.
 */

const PRICES = [100, 120, 90, 110, 130, 104]

const x = (index: number) => 44 + index * 49
const y = (price: number) => 202 - ((price - 80) * 160) / 60

const NOTE = 'fill-muted text-[12px]'
const VALUE = 'fill-ink text-[12px] tabular-nums'
const FALL = 'fill-ink text-[12.5px] font-semibold tabular-nums'
const NAME = 'fill-ink text-[12.5px] font-semibold'

/** A fall as the lesson writes it: `price / peak - 1`, as a whole percent. */
function fall(price: number, peak: number): string {
  return `−${Math.round((1 - price / peak) * 100)}%`
}

export default function Drawdown() {
  // The highest price so far, at each price: the lesson's `peak`.
  const peaks = PRICES.map((_, index) =>
    Math.max(...PRICES.slice(0, index + 1)),
  )
  // The peak as steps: level until a price beats it, then straight up.
  const steps = peaks
    .map((peak, index) =>
      index === 0
        ? `M${x(0)} ${y(peak)}`
        : `H${x(index)}${peak > peaks[index - 1] ? ` V${y(peak)}` : ''}`,
    )
    .join(' ')
  const line = PRICES.map(
    (price, index) => `${index === 0 ? 'M' : 'L'}${x(index)} ${y(price)}`,
  ).join(' ')
  // Prices that sit in a dip are named under their dot, the rest above it.
  const below = [2, 3, 5]

  return (
    <svg
      viewBox="0 0 340 262"
      aria-hidden="true"
      className="mx-auto h-auto w-full max-w-[420px]"
      strokeWidth="1.5"
    >
      {/* Which line is which. */}
      <path
        d="M8 10 H30"
        className="fill-none stroke-series-1"
        strokeWidth="2"
      />
      <text x="36" y="14" className={NOTE}>
        price
      </text>
      <path
        d="M92 10 H114"
        className="fill-none stroke-ink"
        strokeDasharray="5 4"
      />
      <text x="120" y="14" className={NOTE}>
        running peak: the highest so far
      </text>

      {[80, 100, 120, 140].map((price) => (
        <g key={price}>
          <path d={`M30 ${y(price)} H326`} className="stroke-line" />
          <text x="26" y={y(price) + 4} textAnchor="end" className={NOTE}>
            {price}
          </text>
        </g>
      ))}

      <path
        d={steps}
        className="fill-none stroke-ink"
        strokeDasharray="5 4"
        strokeLinejoin="round"
      />
      <path
        d={line}
        className="fill-none stroke-series-1"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* The two falls, each measured down from the peak above it. */}
      {[2, 5].map((index) => (
        <g key={index}>
          <path
            d={`M${x(index)} ${y(peaks[index]) + 3} V${y(PRICES[index]) - 8}`}
            className="fill-none stroke-ink"
            markerEnd="url(#drawdown-arrow)"
          />
          <text x={x(index) + 7} y={y(peaks[index]) + 24} className={FALL}>
            {fall(PRICES[index], peaks[index])}
          </text>
        </g>
      ))}

      {PRICES.map((price, index) => (
        <g key={index}>
          <circle
            cx={x(index)}
            cy={y(price)}
            r="4.5"
            strokeWidth="2"
            className="fill-series-1 stroke-card"
          />
          <text
            x={x(index)}
            y={below.includes(index) ? y(price) + 19 : y(price) - 10}
            textAnchor="middle"
            className={VALUE}
          >
            {price}
          </text>
        </g>
      ))}

      <defs>
        <marker
          id="drawdown-arrow"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto"
        >
          <path d="M0 0 L10 5 L0 10 z" className="fill-ink" stroke="none" />
        </marker>
      </defs>

      <text x="178" y="226" textAnchor="middle" className={NOTE}>
        six prices, in order
      </text>
      <text x="170" y="252" textAnchor="middle" className={NAME}>
        Maximum drawdown: 120 down to 90, {fall(90, 120)}
      </text>
    </svg>
  )
}
