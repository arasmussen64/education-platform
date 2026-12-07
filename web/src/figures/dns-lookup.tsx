/**
 * One DNS lookup, step by step: the laptop asks its resolver once, and the
 * resolver asks down the tree, root, then `test.`, then `shop.test.`,
 * getting a referral from each until the last one answers. Shown in "DNS in
 * depth", with the machines of that topic's labs.
 *
 * The idea beginners get wrong from words is who does the walking: the
 * laptop asks one question and waits, and every other arrow starts at the
 * resolver. So the resolver has one line down the left and each server it
 * asks is a row of its own, numbered in the order things happen.
 */

const BOX = 'fill-card stroke-ink'
const SERVER = 'fill-sunken stroke-ink'
const LANE = 'stroke-line-strong'
const ARROW = 'fill-none stroke-ink'
const NAME = 'fill-ink text-[12.5px] font-semibold'
const NOTE = 'fill-muted text-[12px]'
const STEP = 'fill-ink text-[12px]'
const NUMBER = 'fill-ink text-[12px] font-semibold tabular-nums'

/** Where the resolver's line runs, and where the servers' boxes start. */
const LINE = 40
const SERVERS = 236

const ASKED = [
  {
    y: 150,
    name: 'root',
    zone: 'top of the tree',
    ask: 'asks a root server',
    reply: "referral: test.'s servers",
  },
  {
    y: 222,
    name: 'tld',
    zone: 'for test.',
    ask: 'asks one of those',
    reply: "referral: shop.test's servers",
  },
  {
    y: 294,
    name: 'ns1',
    zone: 'for shop.test.',
    ask: 'asks one of those',
    reply: 'the answer: an address',
  },
]

export default function DnsLookup() {
  return (
    <svg
      viewBox="0 0 340 350"
      aria-hidden="true"
      className="mx-auto h-auto w-full max-w-[420px]"
      strokeWidth="1.5"
    >
      <defs>
        <marker
          id="dns-lookup-arrow"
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

      {/* The laptop: asks once, and waits. */}
      <rect x="8" y="6" width="116" height="42" rx="6" className={BOX} />
      <text x="18" y="24" className={NAME}>
        office
      </text>
      <text x="18" y="40" className={NOTE}>
        its stub resolver
      </text>

      <path
        d="M40 50 V92"
        className={ARROW}
        markerEnd="url(#dns-lookup-arrow)"
      />
      <path
        d="M92 94 V52"
        className={ARROW}
        markerEnd="url(#dns-lookup-arrow)"
      />
      <text x="136" y="66" className={STEP}>
        <tspan className={NUMBER}>1</tspan> asks for api.shop.test, once
      </text>
      <text x="136" y="84" className={STEP}>
        <tspan className={NUMBER}>8</tspan> gets the address back
      </text>

      {/* The resolver does the walking, and keeps what it learns. */}
      <rect x="8" y="94" width="116" height="42" rx="6" className={BOX} />
      <text x="18" y="112" className={NAME}>
        resolver
      </text>
      <text x="18" y="128" className={NOTE}>
        keeps each answer
      </text>
      <path d={`M${LINE} 136 V338`} className={LANE} />

      {ASKED.map((server, index) => (
        <g key={server.name}>
          <rect
            x={SERVERS}
            y={server.y}
            width="98"
            height="46"
            rx="6"
            className={SERVER}
          />
          <text x={SERVERS + 10} y={server.y + 19} className={NAME}>
            {server.name}
          </text>
          <text x={SERVERS + 10} y={server.y + 36} className={NOTE}>
            {server.zone}
          </text>

          {/* The question, across to the server. */}
          <text x={LINE + 10} y={server.y + 7} className={STEP}>
            <tspan className={NUMBER}>{2 + index * 2}</tspan> {server.ask}
          </text>
          <path
            d={`M${LINE + 2} ${server.y + 13} H${SERVERS - 3}`}
            className={ARROW}
            markerEnd="url(#dns-lookup-arrow)"
          />
          {/* What comes back. */}
          <text x={LINE + 10} y={server.y + 31} className={STEP}>
            <tspan className={NUMBER}>{3 + index * 2}</tspan> {server.reply}
          </text>
          <path
            d={`M${SERVERS - 2} ${server.y + 37} H${LINE + 3}`}
            className={ARROW}
            markerEnd="url(#dns-lookup-arrow)"
          />
        </g>
      ))}
    </svg>
  )
}
