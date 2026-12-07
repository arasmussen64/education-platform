/**
 * The 68-95-99.7 rule on the lesson's bags of flour: a normal curve with
 * mean 500 grams and standard deviation 4, and the three ranges, one, two
 * and three standard deviations either side of the mean, marked under it.
 * Shown in "Random variables and distributions".
 *
 * Drawn as the density itself with brackets beneath, because the rule is
 * about areas: the bracket says how wide a range is, and the shaded part of
 * the hump above it is the share of bags inside. The brackets carry the
 * numbers, so the shading is never the only way to tell the ranges apart.
 */

const MEAN = 500
const SD = 4

/** The plot: grams 486 to 514 across, the curve's height up. */
const LEFT = 12
const RIGHT = 348
const BASE = 126
const PEAK = 22
const FROM = 486
const TO = 514

const px = (grams: number) =>
  LEFT + ((grams - FROM) / (TO - FROM)) * (RIGHT - LEFT)

/** The curve's height at a weight, as a share of its height at the mean. */
const height = (grams: number) => Math.exp(-0.5 * ((grams - MEAN) / SD) ** 2)
const py = (grams: number) => BASE - height(grams) * (BASE - PEAK)

/** The curve from one weight to another, as the points of a path. */
function curve(from: number, to: number) {
  const points: string[] = []
  for (let grams = from; grams <= to + 1e-9; grams += 0.25) {
    points.push(`${px(grams).toFixed(1)} ${py(grams).toFixed(1)}`)
  }
  return points.join(' L')
}

/** The area under the curve between two weights. */
const area = (from: number, to: number) =>
  `M${px(from)} ${BASE} L${curve(from, to)} L${px(to)} ${BASE} z`

const RANGES = [
  { sds: 1, share: 'about 68% of bags', y: 162 },
  { sds: 2, share: 'about 95%', y: 196 },
  { sds: 3, share: 'about 99.7%', y: 230 },
]

const NOTE = 'fill-ink text-[12px]'
const TICK = 'fill-muted text-[11px] tabular-nums'

export default function NormalCurve() {
  return (
    <svg
      viewBox="0 0 360 250"
      aria-hidden="true"
      className="mx-auto h-auto w-full max-w-[440px]"
      strokeWidth="1.5"
    >
      {/* Two standard deviations, lightly; one, more strongly, on top. */}
      <path d={area(492, 508)} className="fill-series-1" opacity="0.18" />
      <path d={area(496, 504)} className="fill-series-1" opacity="0.3" />
      {[492, 496, 504, 508].map((grams) => (
        <path
          key={grams}
          d={`M${px(grams)} ${BASE} V${py(grams)}`}
          className="stroke-card"
          strokeWidth="2"
        />
      ))}

      <path
        d={`M${curve(FROM, TO)}`}
        className="fill-none stroke-series-1"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* The mean, at the top of the hump. */}
      <path
        d={`M${px(MEAN)} ${BASE} V${PEAK}`}
        className="stroke-ink"
        strokeDasharray="3 3"
        strokeWidth="1"
      />
      <text x={px(MEAN)} y="14" textAnchor="middle" className={NOTE}>
        mean: 500 g
      </text>

      {/* The line of weights. */}
      <path d={`M${LEFT} ${BASE} H${RIGHT}`} className="stroke-line-strong" />
      {[488, 492, 496, 500, 504, 508, 512].map((grams) => (
        <g key={grams}>
          <path d={`M${px(grams)} ${BASE} v4`} className="stroke-line-strong" />
          <text
            x={px(grams)}
            y={BASE + 17}
            textAnchor="middle"
            className={TICK}
          >
            {grams}
          </text>
        </g>
      ))}

      {/* One bracket for each range, widest last. */}
      {RANGES.map(({ sds, share, y }) => {
        const from = MEAN - sds * SD
        const to = MEAN + sds * SD
        return (
          <g key={sds}>
            <path
              d={`M${px(from)} ${y - 5} v5 H${px(to)} v-5`}
              className="fill-none stroke-ink"
            />
            <text x={px(MEAN)} y={y + 15} textAnchor="middle" className={NOTE}>
              {from} to {to}: {share}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
