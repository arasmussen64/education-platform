import { type PointerEvent, useId, useState } from 'react'
import { compound, dollars, niceCeiling, simple } from './growth.ts'

/**
 * $1,000 growing with simple and with compound interest, with the rate and
 * the number of years to change. Shown in "Compound interest and growth":
 * the lesson says simple interest grows in a straight line and compound
 * interest curves away from it; here the learner can watch it happen.
 *
 * Two lines, so each is named at its end as well as coloured, and the same
 * numbers can be opened as a table.
 */

const START = 1000

// The chart's drawing area, in the SVG's own units.
const WIDTH = 520
const HEIGHT = 280
const LEFT = 58
const RIGHT = WIDTH - 104 // room for each line's name and end value
const TOP = 14
const BOTTOM = HEIGHT - 34

export default function CompoundGrowth() {
  const [percent, setPercent] = useState(7)
  const [years, setYears] = useState(30)
  // The year under the pointer, when it's over the chart.
  const [hover, setHover] = useState<number | null>(null)
  const rateId = useId()
  const yearsId = useId()

  const rate = percent / 100
  const top = niceCeiling(compound(START, rate, years))
  const x = (year: number) => LEFT + ((RIGHT - LEFT) * year) / years
  const y = (amount: number) => BOTTOM - ((BOTTOM - TOP) * amount) / top
  const line = (worth: (year: number) => number) =>
    Array.from(
      { length: years + 1 },
      (_, year) => `${year === 0 ? 'M' : 'L'}${x(year)} ${y(worth(year))}`,
    ).join(' ')
  const compoundAt = (year: number) => compound(START, rate, year)
  const simpleAt = (year: number) => simple(START, rate, year)

  // Each line's name sits at its end. When the ends are close the names
  // would overlap, so they're pushed apart, compound above.
  let compoundLabel = y(compoundAt(years))
  let simpleLabel = y(simpleAt(years))
  if (simpleLabel - compoundLabel < 34) {
    const middle = (simpleLabel + compoundLabel) / 2
    compoundLabel = middle - 17
    simpleLabel = middle + 17
  }

  function onMove(event: PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    if (box.width === 0) return
    const at = ((event.clientX - box.left) / box.width) * WIDTH
    const year = Math.round(((at - LEFT) / (RIGHT - LEFT)) * years)
    setHover(Math.min(years, Math.max(0, year)))
  }

  const shown = hover ?? years
  const tableYears = Array.from({ length: years / 5 + 1 }, (_, i) => i * 5)

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <label htmlFor={rateId} className="flex items-center gap-2">
          Rate
          <input
            id={rateId}
            type="range"
            min={1}
            max={12}
            step={1}
            value={percent}
            onChange={(event) => setPercent(Number(event.target.value))}
            aria-valuetext={`${percent}% a year`}
            className="accent-ink"
          />
          <span className="w-20 tabular-nums">{percent}% a year</span>
        </label>
        <label htmlFor={yearsId} className="flex items-center gap-2">
          Time
          <input
            id={yearsId}
            type="range"
            min={5}
            max={40}
            step={5}
            value={years}
            onChange={(event) => {
              setYears(Number(event.target.value))
              setHover(null)
            }}
            aria-valuetext={`${years} years`}
            className="accent-ink"
          />
          <span className="w-16 tabular-nums">{years} years</span>
        </label>
      </div>

      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        aria-hidden="true"
        className="h-auto w-full max-w-[560px] touch-none"
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
      >
        {/* The scale: three quiet lines and their amounts. */}
        {[0, top / 2, top].map((amount) => (
          <g key={amount}>
            <path
              d={`M${LEFT} ${y(amount)} H${RIGHT}`}
              className={amount === 0 ? 'stroke-line-strong' : 'stroke-line'}
            />
            <text
              x={LEFT - 8}
              y={y(amount) + 4}
              textAnchor="end"
              className="fill-muted text-[12px] tabular-nums"
            >
              {dollars(amount)}
            </text>
          </g>
        ))}
        <text x={LEFT} y={HEIGHT - 10} className="fill-muted text-[12px]">
          Year 0
        </text>
        <text
          x={RIGHT}
          y={HEIGHT - 10}
          textAnchor="end"
          className="fill-muted text-[12px]"
        >
          Year {years}
        </text>

        <path
          d={line(simpleAt)}
          className="fill-none stroke-series-2"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d={line(compoundAt)}
          className="fill-none stroke-series-1"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Each line's name and what it ends at, in the text colour: the
            dot beside it carries the line's colour. */}
        <circle
          cx={RIGHT + 10}
          cy={compoundLabel - 9}
          r="4"
          className="fill-series-1"
        />
        <text
          x={RIGHT + 19}
          y={compoundLabel - 5}
          className="fill-ink text-[12px]"
        >
          Compound
        </text>
        <text
          x={RIGHT + 19}
          y={compoundLabel + 10}
          className="fill-ink text-[12px] font-semibold tabular-nums"
        >
          {dollars(compoundAt(years))}
        </text>
        <circle
          cx={RIGHT + 10}
          cy={simpleLabel - 9}
          r="4"
          className="fill-series-2"
        />
        <text
          x={RIGHT + 19}
          y={simpleLabel - 5}
          className="fill-ink text-[12px]"
        >
          Simple
        </text>
        <text
          x={RIGHT + 19}
          y={simpleLabel + 10}
          className="fill-ink text-[12px] font-semibold tabular-nums"
        >
          {dollars(simpleAt(years))}
        </text>

        {/* The year under the pointer. */}
        {hover !== null && (
          <g>
            <path
              d={`M${x(hover)} ${TOP} V${BOTTOM}`}
              className="stroke-muted"
              strokeDasharray="3 3"
            />
            <circle
              cx={x(hover)}
              cy={y(simpleAt(hover))}
              r="4.5"
              className="fill-series-2 stroke-card"
              strokeWidth="2"
            />
            <circle
              cx={x(hover)}
              cy={y(compoundAt(hover))}
              r="4.5"
              className="fill-series-1 stroke-card"
              strokeWidth="2"
            />
          </g>
        )}
      </svg>

      {/* What the chart says in words, for the year pointed at (or the last). */}
      <p className="text-sm tabular-nums" aria-live="polite">
        <strong>
          After {shown} {shown === 1 ? 'year' : 'years'}:
        </strong>{' '}
        compound {dollars(compoundAt(shown))}, simple {dollars(simpleAt(shown))}
        . The gap, {dollars(compoundAt(shown) - simpleAt(shown))}, is interest
        earned on interest.
      </p>

      <details className="text-sm">
        <summary className="cursor-pointer text-muted">Show as a table</summary>
        <table className="mt-2">
          <thead>
            <tr>
              <th scope="col">Year</th>
              <th scope="col">Simple</th>
              <th scope="col">Compound</th>
            </tr>
          </thead>
          <tbody>
            {tableYears.map((year) => (
              <tr key={year}>
                <td className="tabular-nums">{year}</td>
                <td className="tabular-nums">{dollars(simpleAt(year))}</td>
                <td className="tabular-nums">{dollars(compoundAt(year))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  )
}
