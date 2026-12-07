/**
 * A list of cash flows on a timeline, each moved back to today: the
 * lesson's `[-1000, 600, 600]` at 10%, which is worth 41.32. Shown in
 * "Present and future value".
 *
 * The loop in the lesson divides each flow by a different power, and the
 * slip it warns about is the first power. So the three flows stand at
 * their own times, each with the number it's divided by under it, and each
 * bar is drawn twice: a dashed outline for the amount when it's paid, and a
 * solid bar for what that's worth today. The further off a payment is, the
 * more of its outline is empty.
 *
 * One series, so the bars are the first chart colour and every number is
 * written out; the outline and the fill differ in line and fill, not only
 * in colour.
 */

const FLOWS = [-1000, 600, 600]
const RATE = 0.1
const WHEN = ['today', 'in 1 year', 'in 2 years']

/** Where zero is, and how many units of the drawing one dollar takes. */
const ZERO = 116
const SCALE = 0.1
const COLUMNS = [60, 170, 280]
const BAR = 46

const NAME = 'fill-ink text-[12.5px] font-semibold'
const NOTE = 'fill-muted text-[12px]'
const SUM = 'fill-ink font-mono text-[12px]'
const AMOUNT = 'fill-ink text-[12.5px] font-semibold tabular-nums'

/** 545.4545… as "545.45", −1000 as "−1,000.00": a real minus sign. */
function money(amount: number): string {
  const text = Math.abs(amount).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  return amount < 0 ? `−${text}` : text
}

/** What one flow is worth today: the lesson's `flows[t] / (1 + rate) ** t`. */
function worthToday(flow: number, years: number): number {
  return flow / (1 + RATE) ** years
}

export default function DiscountingTimeline() {
  const today = FLOWS.map(worthToday)
  const total = today.reduce((sum, value) => sum + value, 0)

  return (
    <svg
      viewBox="0 0 340 292"
      aria-hidden="true"
      className="mx-auto h-auto w-full max-w-[420px]"
      strokeWidth="1.5"
    >
      {FLOWS.map((flow, t) => {
        const x = COLUMNS[t]
        const paid = Math.abs(flow) * SCALE
        const worth = Math.abs(today[t]) * SCALE
        const up = flow > 0
        return (
          <g key={t}>
            <text x={x} y="14" textAnchor="middle" className={NOTE}>
              {WHEN[t]}
            </text>
            <text x={x} y="32" textAnchor="middle" className={AMOUNT}>
              {flow < 0 ? `pay ${money(-flow)}` : `get ${money(flow)}`}
            </text>
            {/* Solid: what it's worth today. */}
            <rect
              x={x - BAR / 2}
              y={up ? ZERO - worth : ZERO}
              width={BAR}
              height={worth}
              className="fill-series-1"
            />
            {/* Dashed: the amount at the time it's paid. */}
            <rect
              x={x - BAR / 2}
              y={up ? ZERO - paid : ZERO}
              width={BAR}
              height={paid}
              strokeDasharray="4 3"
              className="fill-none stroke-ink"
            />
          </g>
        )
      })}

      {/* The line of zero, and time running along it. */}
      <path d="M20 116 H326" className="stroke-ink" />

      {/* Under each payment that comes later: the sum that moves it back. */}
      {[1, 2].map((t) => (
        <g key={t}>
          <text x={COLUMNS[t]} y="136" textAnchor="middle" className={SUM}>
            ÷ {t === 1 ? '1.1' : '1.21'}
          </text>
          <text x={COLUMNS[t]} y="155" textAnchor="middle" className={AMOUNT}>
            {money(today[t])}
          </text>
          <text x={COLUMNS[t]} y="171" textAnchor="middle" className={NOTE}>
            today
          </text>
        </g>
      ))}
      <text x={COLUMNS[0]} y="234" textAnchor="middle" className={SUM}>
        ÷ 1
      </text>
      <text x={COLUMNS[0]} y="253" textAnchor="middle" className={AMOUNT}>
        {money(today[0])}
      </text>

      {/* Which bar is which. */}
      <rect
        x="126"
        y="194"
        width="18"
        height="12"
        strokeDasharray="4 3"
        className="fill-none stroke-ink"
      />
      <text x="152" y="205" className={NOTE}>
        the amount when it&apos;s paid
      </text>
      <rect x="126" y="216" width="18" height="12" className="fill-series-1" />
      <text x="152" y="227" className={NOTE}>
        what that is worth today
      </text>

      <text x="170" y="281" textAnchor="middle" className={NAME}>
        Worth today: {today.map(money).join(' + ')} = {money(total)}
      </text>
    </svg>
  )
}
