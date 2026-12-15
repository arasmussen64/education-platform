import { useId, useState } from 'react'
import { exchange, MAX_DELAY, MIN_DELAY, TRUE_OFFSET } from './ntp.ts'

/**
 * One NTP exchange, with the trip out and the trip back to change. Shown in
 * "Time", beside the lesson's worked example: the client sends at 1000 by
 * its own clock, the server's clock is really 480 ms ahead, and the trip
 * out takes 50 ms while the trip back takes 10. NTP's sum then says 500:
 * wrong by half the difference between the two trips, and never by more
 * than half the round trip. Make the trips equal and the error is 0.
 *
 * Time runs down the page. The server's 2 ms is drawn wider than it is, so
 * T2 and T3 never sit on top of each other.
 */

const WIDTH = 360
const HEIGHT = 236
const CLIENT = 110
const SERVER = 250
const TOP = 52
const PX_PER_MS = 0.7
const SERVER_GAP = 22 // the server's 2 ms, not to scale
const LABEL = 'fill-ink font-mono text-[14px]'
const NAME = 'fill-ink text-[14px] font-semibold'
const NOTE = 'fill-muted text-[14px]'
// A trip's label sits on a patch of the card's colour, so its arrow, which
// runs through it, never makes it hard to read.
const TRIP = 'fill-muted stroke-card text-[14px]'
const LANE = 'stroke-line-strong'
const ARROW = 'fill-none stroke-ink'

export default function NtpExchange() {
  const [out, setOut] = useState(50)
  const [back, setBack] = useState(10)
  const outId = useId()
  const backId = useId()
  const sums = exchange(out, back)

  const y1 = TOP
  const y2 = y1 + out * PX_PER_MS
  const y3 = y2 + SERVER_GAP
  const y4 = y3 + back * PX_PER_MS

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <label htmlFor={outId} className="flex items-center gap-2">
          Trip out
          <input
            id={outId}
            type="range"
            min={MIN_DELAY}
            max={MAX_DELAY}
            step={1}
            value={out}
            onChange={(event) => setOut(Number(event.target.value))}
            aria-valuetext={`${out} ms`}
            className="accent-ink"
          />
          <span className="w-14 font-mono tabular-nums">{out} ms</span>
        </label>
        <label htmlFor={backId} className="flex items-center gap-2">
          Trip back
          <input
            id={backId}
            type="range"
            min={MIN_DELAY}
            max={MAX_DELAY}
            step={1}
            value={back}
            onChange={(event) => setBack(Number(event.target.value))}
            aria-valuetext={`${back} ms`}
            className="accent-ink"
          />
          <span className="w-14 font-mono tabular-nums">{back} ms</span>
        </label>
      </div>

      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        aria-hidden="true"
        className="mx-auto h-auto w-full max-w-[420px]"
        strokeWidth="1.5"
      >
        <defs>
          <marker
            id="ntp-exchange-arrow"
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

        {/* The two machines, each with a line running down through time. */}
        <text x={CLIENT} y="18" textAnchor="middle" className={NAME}>
          client
        </text>
        <text x={CLIENT} y="34" textAnchor="middle" className={NOTE}>
          its own clock
        </text>
        <text x={SERVER} y="18" textAnchor="middle" className={NAME}>
          server
        </text>
        <text x={SERVER} y="34" textAnchor="middle" className={NOTE}>
          its own clock
        </text>
        <path d={`M${CLIENT} 42 V${HEIGHT - 4}`} className={LANE} />
        <path d={`M${SERVER} 42 V${HEIGHT - 4}`} className={LANE} />

        {/* The request, and the answer. */}
        <path
          d={`M${CLIENT} ${y1} L${SERVER - 2} ${y2}`}
          className={ARROW}
          markerEnd="url(#ntp-exchange-arrow)"
        />
        <path
          d={`M${SERVER} ${y3} L${CLIENT + 2} ${y4}`}
          className={ARROW}
          markerEnd="url(#ntp-exchange-arrow)"
        />
        <text
          x={(CLIENT + SERVER) / 2}
          y={(y1 + y2) / 2 - 6}
          textAnchor="middle"
          className={TRIP}
          strokeWidth="4"
          paintOrder="stroke"
        >
          out {out} ms
        </text>
        <text
          x={(CLIENT + SERVER) / 2}
          y={(y3 + y4) / 2 + 16}
          textAnchor="middle"
          className={TRIP}
          strokeWidth="4"
          paintOrder="stroke"
        >
          back {back} ms
        </text>

        {/* The four timestamps, each by the clock of the machine it's on. */}
        <text x={CLIENT - 6} y={y1 + 4} textAnchor="end" className={LABEL}>
          T1 {sums.t1}
        </text>
        <text x={SERVER + 6} y={y2 + 4} className={LABEL}>
          T2 {sums.t2}
        </text>
        <text x={SERVER + 6} y={y3 + 4} className={LABEL}>
          T3 {sums.t3}
        </text>
        <text x={CLIENT - 6} y={y4 + 4} textAnchor="end" className={LABEL}>
          T4 {sums.t4}
        </text>
      </svg>

      <div className="space-y-1 text-sm tabular-nums">
        <p>
          T1 {sums.t1}, T2 {sums.t2}, T3 {sums.t3}, T4 {sums.t4} (ms, each by
          its own machine’s clock).
        </p>
        <p>
          Delay = ({sums.t4} − {sums.t1}) − ({sums.t3} − {sums.t2}) ={' '}
          <strong>{sums.delay} ms</strong>
        </p>
        <p>
          NTP says the server is <strong>{sums.measured} ms</strong> ahead; it
          is really {TRUE_OFFSET}. Wrong by {sums.error} ms (half of out −
          back), within the bound of {sums.bound} ms (half the round trip).
        </p>
      </div>
    </div>
  )
}
