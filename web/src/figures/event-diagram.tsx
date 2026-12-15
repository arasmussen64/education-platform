/**
 * The lesson's worked event diagram in "Time": three machines, lon, fra
 * and dub, seven events and two messages, each event stamped with its
 * Lamport time (above) and its vector (below, in the order lon, fra, dub),
 * as the lab files write them. l1 and f1 are ringed: neither could have
 * known of the other, so they are concurrent, though their Lamport times
 * are equal, and d1's 1 is smaller than f3's 4 though they are concurrent
 * too.
 *
 * Time runs left to right. A label sits on a patch of the card's colour,
 * so an arrow behind it never makes it hard to read.
 */

type Machine = 'lon' | 'fra' | 'dub'
type Event = {
  name: string
  on: Machine
  x: number
  lamport: number
  vector: string
}

const ROWS: Record<Machine, number> = { lon: 66, fra: 141, dub: 216 }
// Each machine's events sit at least 74 apart, so their labels never touch
// at the text size a phone needs; events on different machines may share a
// column.
const WIDTH = 400
const HEIGHT = 246

const EVENTS: Event[] = [
  { name: 'd1', on: 'dub', x: 70, lamport: 1, vector: '0,0,1' },
  { name: 'l1', on: 'lon', x: 90, lamport: 1, vector: '1,0,0' },
  { name: 'f1', on: 'fra', x: 90, lamport: 1, vector: '0,1,0' },
  { name: 'l2', on: 'lon', x: 170, lamport: 2, vector: '2,0,0' },
  { name: 'f2', on: 'fra', x: 216, lamport: 3, vector: '2,2,0' },
  { name: 'f3', on: 'fra', x: 290, lamport: 4, vector: '2,3,0' },
  { name: 'd2', on: 'dub', x: 360, lamport: 5, vector: '2,3,2' },
]

const MESSAGES = [
  { label: 'm1', from: 'l2', to: 'f2' },
  { label: 'm2', from: 'f3', to: 'd2' },
]

const LABEL = 'fill-ink stroke-card font-mono text-[15.5px]'
const NAME = 'fill-ink text-[15.5px] font-semibold'
const NOTE = 'fill-muted text-[15.5px]'

function at(name: string) {
  const event = EVENTS.find((e) => e.name === name)!
  return { x: event.x, y: ROWS[event.on] }
}

export default function EventDiagram() {
  const l1 = at('l1')
  const f1 = at('f1')
  return (
    <div className="space-y-2">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        aria-hidden="true"
        className="mx-auto h-auto w-full max-w-[420px]"
        strokeWidth="1.5"
      >
        <defs>
          <marker
            id="event-diagram-arrow"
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

        {/* The machines, each a line running through time. */}
        {(Object.keys(ROWS) as Machine[]).map((machine) => (
          <g key={machine}>
            <text x="6" y={ROWS[machine] + 5} className={NAME}>
              {machine}
            </text>
            <path
              d={`M40 ${ROWS[machine]} H${WIDTH - 6}`}
              className="stroke-line-strong"
            />
          </g>
        ))}

        {/* The two concurrent events, ringed. */}
        <ellipse
          cx={l1.x}
          cy={(l1.y + f1.y) / 2}
          rx="28"
          ry={(f1.y - l1.y) / 2 + 43}
          className="fill-none stroke-series-2"
          strokeDasharray="5 4"
        />
        <text x={l1.x} y="18" textAnchor="middle" className={NOTE}>
          concurrent
        </text>

        {/* The messages. */}
        {MESSAGES.map((message) => {
          const from = at(message.from)
          const to = at(message.to)
          return (
            <g key={message.label}>
              <path
                d={`M${from.x} ${from.y} L${to.x - 2} ${to.y - 5}`}
                className="fill-none stroke-ink"
                markerEnd="url(#event-diagram-arrow)"
              />
              <text
                x={(from.x + to.x) / 2 + 10}
                y={(from.y + to.y) / 2}
                className="fill-ink stroke-card font-mono text-[15.5px] italic"
                strokeWidth="4"
                paintOrder="stroke"
              >
                {message.label}
              </text>
            </g>
          )
        })}

        {/* Each event: its dot, its name and Lamport time above, its
            vector below. */}
        {EVENTS.map((event) => {
          const { x, y } = at(event.name)
          return (
            <g key={event.name}>
              <circle cx={x} cy={y} r="5" className="fill-series-1" />
              <text
                x={x}
                y={y - 11}
                textAnchor="middle"
                className={LABEL}
                strokeWidth="4"
                paintOrder="stroke"
              >
                {event.name}: {event.lamport}
              </text>
              <text
                x={x}
                y={y + 22}
                textAnchor="middle"
                className={LABEL}
                strokeWidth="4"
                paintOrder="stroke"
              >
                {event.vector}
              </text>
            </g>
          )
        })}
      </svg>
      <p className="text-center text-sm text-muted">
        Above each event: its name and Lamport time. Below: its vector (lon,
        fra, dub).
      </p>
    </div>
  )
}
