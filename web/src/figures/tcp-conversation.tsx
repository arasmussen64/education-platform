/**
 * One whole TCP connection as a conversation between two machines: the
 * three packets of the handshake, the bytes counted each way, and the
 * goodbye. Shown in "TCP and UDP in depth", under the capture it redraws.
 *
 * The capture is ten lines of text that all look alike; which way each
 * packet went is the thing a beginner loses. So each packet is an arrow
 * between two lanes, top to bottom in time, with tcpdump's own words on it.
 * Two lanes only, and labels above the arrows, so it reads on a phone.
 */

const LEFT = 22
const RIGHT = 318
const LANE = 'stroke-line-strong'
const ARROW = 'fill-none stroke-ink'
const CODE = 'fill-ink font-mono text-[12px]'
const TITLE = 'fill-muted text-[12px]'
const NAME = 'fill-ink text-[13px] font-semibold'
const ADDRESS = 'fill-muted font-mono text-[12px]'

type Row =
  | { title: string }
  /** `to` is the lane the packet travels to. */
  | { to: 'database' | 'app'; label: string }

// The lesson's capture (2026-11-12), line for line. tcpdump prints the real
// starting numbers on the two SYNs and counts from 1 after them.
const ROWS: Row[] = [
  { title: 'The handshake: one round trip before any data' },
  { to: 'database', label: '[S] seq 3049429294' },
  { to: 'app', label: '[S.] seq 2447611719, ack 3049429295' },
  { to: 'database', label: '[.] ack 1' },
  { title: 'Data: every byte is counted' },
  { to: 'database', label: '[P.] seq 1:9 (8 bytes)' },
  { to: 'app', label: '[.] ack 9' },
  { to: 'app', label: '[P.] seq 1:12 (11 bytes)' },
  { to: 'database', label: '[.] ack 12' },
  { title: 'Goodbye: each side sends a FIN, which counts as 1' },
  { to: 'database', label: '[F.] seq 9' },
  { to: 'app', label: '[F.] seq 12, ack 10' },
  { to: 'database', label: '[.] ack 13' },
]

const TOP = 44
const TITLE_HEIGHT = 26
const ARROW_HEIGHT = 32

/** Each row with the height it starts at, and where the last one ends. */
function stack(rows: Row[]) {
  const placed: { row: Row; at: number }[] = []
  let y = TOP
  for (const row of rows) {
    placed.push({ row, at: y })
    y += 'title' in row ? TITLE_HEIGHT : ARROW_HEIGHT
  }
  return { placed, bottom: y + 4 }
}

const { placed, bottom } = stack(ROWS)

export default function TcpConversation() {
  return (
    <svg
      viewBox={`0 0 340 ${bottom}`}
      aria-hidden="true"
      className="mx-auto h-auto w-full max-w-[420px]"
      strokeWidth="1.5"
    >
      <defs>
        <marker
          id="tcp-conversation-arrow"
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
      <text x="8" y="16" className={NAME}>
        app
      </text>
      <text x="8" y="32" className={ADDRESS}>
        10.0.1.10
      </text>
      <text x="332" y="16" textAnchor="end" className={NAME}>
        database
      </text>
      <text x="332" y="32" textAnchor="end" className={ADDRESS}>
        10.0.2.20
      </text>
      <path d={`M${LEFT} 40 V${bottom}`} className={LANE} />
      <path d={`M${RIGHT} 40 V${bottom}`} className={LANE} />

      {placed.map(({ row, at }) =>
        'title' in row ? (
          <text
            key={at}
            x="170"
            y={at + 18}
            textAnchor="middle"
            className={TITLE}
          >
            {row.title}
          </text>
        ) : (
          <g key={at}>
            <text x="170" y={at + 13} textAnchor="middle" className={CODE}>
              {row.label}
            </text>
            <path
              d={
                row.to === 'database'
                  ? `M${LEFT + 2} ${at + 20} H${RIGHT - 3}`
                  : `M${RIGHT - 2} ${at + 20} H${LEFT + 3}`
              }
              className={ARROW}
              markerEnd="url(#tcp-conversation-arrow)"
            />
          </g>
        ),
      )}
    </svg>
  )
}
