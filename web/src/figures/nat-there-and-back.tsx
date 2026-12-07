/**
 * Source NAT, one packet out and its answer back: what the gateway rewrites
 * each way. Shown in "NAT and address translation", with the addresses and
 * ports of the lesson's own capture.
 *
 * In words, four address pairs blur together. Here each packet is a card
 * with "from" on the left and "to" on the right, read top to bottom in
 * time, and the half the gateway rewrote is boxed and bold: the source on
 * the way out, the destination on the way back. A column, not lanes side by
 * side, because an address and port must stay readable on a phone.
 */

const STOP = 'fill-sunken stroke-line-strong'
const CARD = 'fill-card stroke-ink'
const CHANGED = 'fill-sunken stroke-ink'
const ARROW = 'fill-none stroke-ink'
const NAME = 'fill-ink text-[12.5px] font-semibold'
const NOTE = 'fill-muted text-[12px]'
const CODE = 'fill-ink font-mono text-[12px]'
const CODE_CHANGED = 'fill-ink font-mono text-[12px] font-bold'

type Item =
  | { stop: string; note: string }
  | { from: string; to: string; changed?: 'from' | 'to' }

const ITEMS: Item[] = [
  { stop: 'laptop', note: 'sends to srv' },
  { from: '10.1.0.10:48902', to: '203.0.113.10:9000' },
  { stop: 'gw', note: 'rewrites the source, writes the pair down' },
  { from: '198.51.100.2:20000', to: '203.0.113.10:9000', changed: 'from' },
  { stop: 'srv', note: 'answers the address it saw' },
  { from: '203.0.113.10:9000', to: '198.51.100.2:20000' },
  { stop: 'gw', note: 'looks the pair up, puts the laptop back' },
  { from: '203.0.113.10:9000', to: '10.1.0.10:48902', changed: 'to' },
  { stop: 'laptop', note: 'gets its answer' },
]

const STOP_HEIGHT = 28
const CARD_HEIGHT = 30
const GAP = 14
const TOP = 22

/** Each stop and packet with the height it starts at, and the whole height. */
function stack(items: Item[]) {
  const placed: { item: Item; at: number }[] = []
  let y = TOP
  for (const item of items) {
    placed.push({ item, at: y })
    y += ('stop' in item ? STOP_HEIGHT : CARD_HEIGHT) + GAP
  }
  return { placed, height: y - GAP + 4 }
}

const { placed, height } = stack(ITEMS)

export default function NatThereAndBack() {
  return (
    <svg
      viewBox={`0 0 340 ${height}`}
      aria-hidden="true"
      className="mx-auto h-auto w-full max-w-[420px]"
      strokeWidth="1.5"
    >
      <defs>
        <marker
          id="nat-there-and-back-arrow"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto"
        >
          <path d="M0 0 L10 5 L0 10 z" className="fill-ink" stroke="none" />
        </marker>
      </defs>

      {/* What the two halves of every packet card are. */}
      <text x="96" y="13" textAnchor="middle" className={NOTE}>
        packet from
      </text>
      <text x="244" y="13" textAnchor="middle" className={NOTE}>
        packet to
      </text>

      {placed.map(({ item, at }, index) => (
        <g key={at}>
          {'stop' in item ? (
            <>
              <rect
                x="4"
                y={at}
                width="332"
                height={STOP_HEIGHT}
                rx="14"
                className={STOP}
              />
              <text x="18" y={at + 18} className={NAME}>
                {item.stop}
              </text>
              <text x="70" y={at + 18} className={NOTE}>
                {item.note}
              </text>
            </>
          ) : (
            <>
              <rect
                x="22"
                y={at}
                width="296"
                height={CARD_HEIGHT}
                rx="4"
                className={CARD}
              />
              <path
                d={`M170 ${at} v${CARD_HEIGHT}`}
                className="stroke-line-strong"
              />
              {item.changed && (
                <rect
                  x={item.changed === 'from' ? 22 : 170}
                  y={at}
                  width="148"
                  height={CARD_HEIGHT}
                  rx="4"
                  strokeWidth="2.5"
                  className={CHANGED}
                />
              )}
              <text
                x="96"
                y={at + 19}
                textAnchor="middle"
                className={item.changed === 'from' ? CODE_CHANGED : CODE}
              >
                {item.from}
              </text>
              <text
                x="244"
                y={at + 19}
                textAnchor="middle"
                className={item.changed === 'to' ? CODE_CHANGED : CODE}
              >
                {item.to}
              </text>
            </>
          )}
          {/* On to the next stop or packet. */}
          {index < placed.length - 1 && (
            <path
              d={`M170 ${at + ('stop' in item ? STOP_HEIGHT : CARD_HEIGHT) + 2} v${GAP - 5}`}
              className={ARROW}
              markerEnd="url(#nat-there-and-back-arrow)"
            />
          )}
        </g>
      ))}
    </svg>
  )
}
