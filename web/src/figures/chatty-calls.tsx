import { useId, useState } from 'react'
import { seconds, waitSeconds } from './chatty.ts'

/**
 * Calls made one after another, each paying its crossings of the link,
 * against one call for the same job. Shown in "The fallacies of distributed
 * computing", under "Latency is zero": the lesson's warehouse sync makes
 * 300 calls at 80 ms a round trip and two crossings a call, 48 seconds,
 * against its 30-second deadline. The learner can change all three and
 * watch the bar cross the deadline.
 *
 * Two bars, each named in words beside it, so colour is never the only
 * way to tell them apart; the deadline is a dashed line with its own label.
 */

const DEADLINE = 30

// The chart's drawing area, in the SVG's own units.
const WIDTH = 520
const HEIGHT = 150
const LEFT = 120
const RIGHT = WIDTH - 20
const BAR = 30

export default function ChattyCalls() {
  const [calls, setCalls] = useState(300)
  const [roundTrip, setRoundTrip] = useState(80)
  const [crossings, setCrossings] = useState(2)
  const callsId = useId()
  const tripId = useId()
  const crossId = useId()

  const many = waitSeconds(calls, roundTrip, crossings)
  const one = waitSeconds(1, roundTrip, crossings)
  // The scale reaches past the deadline and past the longest bar.
  const top = Math.max(60, Math.ceil(many / 30) * 30)
  const x = (value: number) => LEFT + ((RIGHT - LEFT) * value) / top
  const over = many > DEADLINE

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <label htmlFor={callsId} className="flex items-center gap-2">
          Calls
          <input
            id={callsId}
            type="range"
            min={1}
            max={500}
            step={1}
            value={calls}
            onChange={(event) => setCalls(Number(event.target.value))}
            aria-valuetext={`${calls} calls`}
            className="accent-ink"
          />
          <span className="w-12 tabular-nums">{calls}</span>
        </label>
        <label htmlFor={tripId} className="flex items-center gap-2">
          Round trip
          <input
            id={tripId}
            type="range"
            min={1}
            max={200}
            step={1}
            value={roundTrip}
            onChange={(event) => setRoundTrip(Number(event.target.value))}
            aria-valuetext={`${roundTrip} milliseconds`}
            className="accent-ink"
          />
          <span className="w-16 tabular-nums">{roundTrip} ms</span>
        </label>
        <label htmlFor={crossId} className="flex items-center gap-2">
          Crossings a call
          <input
            id={crossId}
            type="range"
            min={1}
            max={3}
            step={1}
            value={crossings}
            onChange={(event) => setCrossings(Number(event.target.value))}
            aria-valuetext={`${crossings} crossings`}
            className="accent-ink"
          />
          <span className="w-6 tabular-nums">{crossings}</span>
        </label>
      </div>

      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        aria-hidden="true"
        className="h-auto w-full max-w-[560px]"
      >
        <text
          x={LEFT - 10}
          y={38}
          textAnchor="end"
          className="fill-ink text-[12px]"
        >
          One at a time
        </text>
        <rect
          x={LEFT}
          y={18}
          width={Math.max(1, x(many) - LEFT)}
          height={BAR}
          className="fill-series-1"
        />
        <text
          x={LEFT - 10}
          y={92}
          textAnchor="end"
          className="fill-ink text-[12px]"
        >
          One call for all
        </text>
        <rect
          x={LEFT}
          y={72}
          width={Math.max(1, x(one) - LEFT)}
          height={BAR}
          className="fill-series-2"
        />

        {/* The deadline: a dashed line across both bars. */}
        <path
          d={`M${x(DEADLINE)} 10 V${HEIGHT - 30}`}
          className="stroke-ink"
          strokeDasharray="4 3"
          strokeWidth="1.5"
        />
        <text
          x={x(DEADLINE)}
          y={HEIGHT - 16}
          textAnchor="middle"
          className="fill-muted text-[12px]"
        >
          deadline, 30 s
        </text>
        <path
          d={`M${LEFT} ${HEIGHT - 30} H${RIGHT}`}
          className="stroke-line-strong"
        />
        <text
          x={LEFT}
          y={HEIGHT - 16}
          className="fill-muted text-[12px] tabular-nums"
        >
          0 s
        </text>
        <text
          x={RIGHT}
          y={HEIGHT - 16}
          textAnchor="end"
          className="fill-muted text-[12px] tabular-nums"
        >
          {top} s
        </text>
      </svg>

      <p className="text-sm tabular-nums" aria-live="polite">
        <strong>
          {calls} {calls === 1 ? 'call' : 'calls'} one after another:
        </strong>{' '}
        {calls} × {crossings} × {roundTrip} ms = {seconds(many)}
        {over
          ? ', past the 30-second deadline'
          : ', inside the 30-second deadline'}
        . One call for all of them waits {seconds(one)}.
      </p>
    </div>
  )
}
