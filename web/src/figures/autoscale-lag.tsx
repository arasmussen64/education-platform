import { useId, useState } from 'react'
import {
  busiestBeforeHelp,
  capacityAt,
  CROSSES_AT,
  highestSafeTarget,
  loadAt,
  percent,
} from './autoscale.ts'

/**
 * Load against capacity while an autoscaler reacts. Shown in "Capacity",
 * under "Why 90% is too late": the load climbs by 5% of the trigger level a
 * minute, crosses a 90% target at minute 4, and new servers serve 7
 * minutes later; meanwhile the old fleet climbs to 121.5% of what it can
 * do. The learner changes the climb, the target and the delay and watches
 * the overload appear and go.
 *
 * Two lines, named in a legend in words (load, capacity), and the overload
 * shaded; every number the drawing shows is also said in the sentence
 * under it, so colour is never the only way to read it.
 */

const MINUTES = 20
const TOP = 200

// The chart's drawing area, in the SVG's own units.
const WIDTH = 520
const HEIGHT = 220
const LEFT = 60
const RIGHT = WIDTH - 12
const BOTTOM = HEIGHT - 34
const UP = 16

// The axes' numbers. The drawing shrinks to fit a phone (about 0.6 of its
// own size at 390 px wide), so its text is drawn larger there, and comes
// out about 11 px on a phone and 13 px on a wider screen.
const AXIS_TEXT = 'fill-muted text-[18px] tabular-nums sm:text-[12px]'

export default function AutoscaleLag() {
  const [climb, setClimb] = useState(5)
  const [target, setTarget] = useState(90)
  const [delay, setDelay] = useState(7)
  const climbId = useId()
  const targetId = useId()
  const delayId = useId()

  const x = (t: number) => LEFT + ((RIGHT - LEFT) * t) / MINUTES
  const y = (value: number) =>
    BOTTOM - ((BOTTOM - UP) * Math.min(Math.max(value, 0), TOP)) / TOP
  const steps = Array.from({ length: MINUTES * 4 + 1 }, (_, i) => i / 4)
  const load = steps.map((t) => `${x(t)},${y(loadAt(t, target, climb))}`)
  const capacity = steps.map((t) => `${x(t)},${y(capacityAt(t, delay))}`)
  // The overload: where the load is above what the fleet can do.
  const over = steps.filter(
    (t) => loadAt(t, target, climb) > capacityAt(t, delay),
  )
  const busiest = busiestBeforeHelp(target, climb, delay)
  const safe = highestSafeTarget(climb, delay)
  const arrives = CROSSES_AT + delay

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <label htmlFor={climbId} className="flex items-center gap-2">
          Climb a minute
          <input
            id={climbId}
            type="range"
            min={1}
            max={10}
            step={1}
            value={climb}
            onChange={(event) => setClimb(Number(event.target.value))}
            aria-valuetext={`${climb}% of the trigger level a minute`}
            className="accent-ink"
          />
          <span className="w-10 tabular-nums">{climb}%</span>
        </label>
        <label htmlFor={targetId} className="flex items-center gap-2">
          Target
          <input
            id={targetId}
            type="range"
            min={50}
            max={95}
            step={1}
            value={target}
            onChange={(event) => setTarget(Number(event.target.value))}
            aria-valuetext={`a target of ${target}%`}
            className="accent-ink"
          />
          <span className="w-10 tabular-nums">{target}%</span>
        </label>
        <label htmlFor={delayId} className="flex items-center gap-2">
          Delay
          <input
            id={delayId}
            type="range"
            min={2}
            max={12}
            step={1}
            value={delay}
            onChange={(event) => setDelay(Number(event.target.value))}
            aria-valuetext={`${delay} minutes`}
            className="accent-ink"
          />
          <span className="w-14 tabular-nums">{delay} min</span>
        </label>
      </div>

      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        aria-hidden="true"
        className="h-auto w-full max-w-[560px]"
      >
        {over.map((t) => (
          <rect
            key={t}
            x={x(t)}
            y={y(loadAt(t, target, climb))}
            width={(RIGHT - LEFT) / (MINUTES * 4)}
            height={Math.max(
              0,
              y(capacityAt(t, delay)) - y(loadAt(t, target, climb)),
            )}
            className="fill-series-3"
            opacity="0.45"
          />
        ))}
        <path
          d={`M${LEFT} ${BOTTOM} H${RIGHT}`}
          className="stroke-line-strong"
        />
        <path d={`M${LEFT} ${UP} V${BOTTOM}`} className="stroke-line-strong" />
        {[0, 100, 200].map((v) => (
          <text
            key={v}
            x={LEFT - 6}
            y={y(v) + 4}
            textAnchor="end"
            className={AXIS_TEXT}
          >
            {v}%
          </text>
        ))}
        {[0, 10, 20].map((t) => (
          <text
            key={t}
            x={x(t)}
            y={HEIGHT - 4}
            // The last label ends at the axis's end, so it isn't cut off.
            textAnchor={t === MINUTES ? 'end' : 'middle'}
            className={AXIS_TEXT}
          >
            {t} min
          </text>
        ))}
        <path
          d={`M${x(CROSSES_AT)} ${UP} V${BOTTOM}`}
          className="stroke-ink"
          strokeDasharray="4 3"
        />
        <polyline
          points={capacity.join(' ')}
          fill="none"
          className="stroke-series-2"
          strokeWidth="2.5"
        />
        <polyline
          points={load.join(' ')}
          fill="none"
          className="stroke-series-1"
          strokeWidth="2.5"
        />
      </svg>

      <ul className="flex flex-wrap gap-x-5 text-sm">
        <li className="flex items-center gap-1.5">
          <span className="inline-block h-1 w-5 bg-series-1" /> load
        </li>
        <li className="flex items-center gap-1.5">
          <span className="inline-block h-1 w-5 bg-series-2" /> what the fleet
          can do
        </li>
        <li className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 bg-series-3 opacity-50" />{' '}
          overload
        </li>
        <li className="text-muted">Dashed: the load crosses the target.</li>
      </ul>

      <p className="text-sm tabular-nums" aria-live="polite">
        <strong>
          Target {target}%, climbing {climb}% of it a minute, help {delay}{' '}
          minutes away:
        </strong>{' '}
        busiest before help arrives: {percent(busiest)}
        {busiest > 100 ? ', over what the fleet can do' : ', within it'}. The
        new servers serve at minute {arrives}. The highest safe target at this
        climb and delay is {percent(safe)}.
      </p>
    </div>
  )
}
