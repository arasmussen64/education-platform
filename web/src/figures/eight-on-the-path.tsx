/**
 * The warehouse's path to the stock service, with each of the eight
 * fallacies marked where the lesson's lab measured it. Shown in the recap
 * of "The fallacies of distributed computing": one picture that gathers
 * the eight measurements, each in the lesson's own numbers.
 *
 * Five machines in a row, the provider's part shaded as not the shop's,
 * and a numbered mark on the path for each fallacy. The marks' notes are a
 * list under the drawing, not text inside it: inside, they shrank with the
 * drawing to about 7 pixels on a phone, too small to read. Notes are words,
 * not icons, so the figure reads without colour.
 */

const MACHINES = [
  { name: 'wh', role: 'warehouse PC', x: 42 },
  { name: 'gw', role: 'its router', x: 140 },
  { name: 'isp', role: 'provider', x: 260 },
  { name: 'edge', role: 'data centre', x: 380 },
  { name: 'api', role: 'stock service', x: 486 },
]

/** Each fallacy's number, what the lab measured, and where on the path. */
const MARKS = [
  { n: 1, text: 'reliable: 1 call in 5 slowed by 1 s', at: 296 },
  { n: 2, text: 'latency: 80 ms a round trip', at: 320 },
  { n: 3, text: 'bandwidth: a 4 Mbit/s pipe', at: 344 },
  { n: 4, text: 'secure: the token read at isp', at: 260 },
  { n: 5, text: 'topology: the old address refused', at: 486 },
  { n: 6, text: 'administrator: not the shop’s', at: 228 },
  { n: 7, text: 'cost: 1,350,000 bytes for 7,359', at: 200 },
  { n: 8, text: 'homogeneous: mtu 1400 among 1500s', at: 368 },
]

const LINE_Y = 72
const MARK_Y = 38

export default function EightOnThePath() {
  return (
    <div className="space-y-3">
      <svg
        viewBox="0 0 540 132"
        aria-hidden="true"
        className="mx-auto h-auto w-full max-w-[600px]"
      >
        {/* The provider's part of the path, which the shop doesn't run. */}
        <rect
          x={190}
          y={22}
          width={190}
          height={104}
          rx={6}
          className="fill-line"
        />
        <text
          x={285}
          y={15}
          textAnchor="middle"
          className="fill-muted text-[13px]"
        >
          the provider’s network
        </text>

        <path
          d={`M42 ${LINE_Y} H486`}
          className="stroke-line-strong"
          strokeWidth="2"
        />
        {MACHINES.map((m) => (
          <g key={m.name}>
            <circle
              cx={m.x}
              cy={LINE_Y}
              r={18}
              className="fill-card stroke-ink"
              strokeWidth="1.5"
            />
            <text
              x={m.x}
              y={LINE_Y + 4}
              textAnchor="middle"
              className="fill-ink font-mono text-[12px]"
            >
              {m.name}
            </text>
            <text
              x={m.x}
              y={LINE_Y + 40}
              textAnchor="middle"
              className="fill-muted text-[13px]"
            >
              {m.role}
            </text>
          </g>
        ))}

        {MARKS.map((mark) => (
          <g key={mark.n}>
            <circle cx={mark.at} cy={MARK_Y} r={10} className="fill-series-1" />
            <text
              x={mark.at}
              y={MARK_Y + 4}
              textAnchor="middle"
              className="fill-card text-[12px] font-semibold"
            >
              {mark.n}
            </text>
          </g>
        ))}
      </svg>

      <ol className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
        {MARKS.map((mark) => (
          <li key={mark.n}>{`${mark.n}. ${mark.text}`}</li>
        ))}
      </ol>
    </div>
  )
}
