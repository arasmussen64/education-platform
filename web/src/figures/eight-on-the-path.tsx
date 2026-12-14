/**
 * The warehouse's path to the stock service, with each of the eight
 * fallacies marked where the lesson's lab measured it. Shown in the recap
 * of "The fallacies of distributed computing": one picture that gathers
 * the eight measurements, each in the lesson's own numbers.
 *
 * Five machines in a row, the provider's part shaded as not the shop's,
 * a numbered mark on the path for each fallacy, and the numbers' notes in
 * two columns underneath, so nothing overlaps on a phone. Notes are words,
 * not icons, so the drawing reads without colour.
 */

const MACHINES = [
  { name: 'wh', role: 'warehouse PC', x: 40 },
  { name: 'gw', role: 'its router', x: 140 },
  { name: 'isp', role: 'provider', x: 260 },
  { name: 'edge', role: 'data centre', x: 380 },
  { name: 'api', role: 'stock service', x: 480 },
]

/** Each fallacy's number, what the lab measured, and where on the path. */
const MARKS = [
  { n: 1, text: 'reliable: 1 call in 5 slowed by 1 s', at: 296 },
  { n: 2, text: 'latency: 80 ms a round trip', at: 320 },
  { n: 3, text: 'bandwidth: a 4 Mbit/s pipe', at: 344 },
  { n: 4, text: 'secure: the token read at isp', at: 260 },
  { n: 5, text: 'topology: the old address refused', at: 480 },
  { n: 6, text: 'administrator: not the shop’s', at: 228 },
  { n: 7, text: 'cost: 1,350,000 bytes for 7,359', at: 200 },
  { n: 8, text: 'homogeneous: mtu 1400 among 1500s', at: 368 },
]

const LINE_Y = 72
const MARK_Y = 42
const NOTES_TOP = 134
const ROW = 22

export default function EightOnThePath() {
  return (
    <svg
      viewBox="0 0 540 222"
      aria-hidden="true"
      className="mx-auto h-auto w-full max-w-[600px]"
    >
      {/* The provider's part of the path, which the shop doesn't run. */}
      <rect
        x={190}
        y={26}
        width={190}
        height={82}
        rx={6}
        className="fill-line"
      />
      <text
        x={285}
        y={20}
        textAnchor="middle"
        className="fill-muted text-[11px]"
      >
        the provider’s network
      </text>

      <path
        d={`M40 ${LINE_Y} H480`}
        className="stroke-line-strong"
        strokeWidth="2"
      />
      {MACHINES.map((m) => (
        <g key={m.name}>
          <circle
            cx={m.x}
            cy={LINE_Y}
            r={14}
            className="fill-card stroke-ink"
            strokeWidth="1.5"
          />
          <text
            x={m.x}
            y={LINE_Y + 4}
            textAnchor="middle"
            className="fill-ink font-mono text-[11px]"
          >
            {m.name}
          </text>
          <text
            x={m.x}
            y={LINE_Y + 30}
            textAnchor="middle"
            className="fill-muted text-[10px]"
          >
            {m.role}
          </text>
        </g>
      ))}

      {MARKS.map((mark) => (
        <g key={mark.n}>
          <circle cx={mark.at} cy={MARK_Y} r={9} className="fill-series-1" />
          <text
            x={mark.at}
            y={MARK_Y + 4}
            textAnchor="middle"
            className="fill-card text-[11px] font-semibold"
          >
            {mark.n}
          </text>
        </g>
      ))}

      {MARKS.map((mark, i) => (
        <text
          key={`note-${mark.n}`}
          x={i < 4 ? 12 : 276}
          y={NOTES_TOP + (i % 4) * ROW}
          className="fill-ink text-[11px]"
        >
          {`${mark.n}. ${mark.text}`}
        </text>
      ))}
    </svg>
  )
}
