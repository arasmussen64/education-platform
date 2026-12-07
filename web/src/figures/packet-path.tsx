import { useState } from 'react'
import { SECONDARY_BUTTON } from '../components/styles.ts'
import { DESTINATION_IP, journey, PATH, SOURCE_IP } from './packet.ts'

/**
 * One packet stepping from the laptop to the web server, through a switch
 * and two routers, with Back and Next. At each stop a small table says what
 * is in the frame and the packet, and which of it is new there. Shown in
 * "Layers and packets", with the lesson's own names and addresses.
 *
 * The point to see: the frame's MAC addresses are new after every router,
 * the switch changes nothing, and the IP addresses never change.
 */

const STOPS = journey(PATH)

/** What happens at each stop, in the lesson's words. */
const STORY = [
  "The laptop writes the packet, from its own IP address to web's, and wraps it in a frame. web is on another network, so the frame goes to the router, r1.",
  "The switch reads the frame's destination MAC address and passes the frame on towards r1. It changes nothing: the same frame, the same packet, the same TTL.",
  "r1 takes the frame off, lowers the TTL by one and works out the header's checksum again. Then it builds a new frame, from itself to r2. The IP addresses stay as the laptop wrote them. (In the lesson's lab this link is the tunnel met further down: the packet rides inside another one, itself unchanged.)",
  'r2 does the same: the frame comes off, the TTL goes down by one, and a new frame goes from r2 to web.',
  "The frame is addressed to web's MAC address and the packet to web's IP address, so web keeps it. The IP addresses are the ones it left with. The MAC addresses were new on every link that began at a router.",
]

// The drawing, in the SVG's own units: five boxes in a row.
const WIDTH = 360
const HEIGHT = 112
const BOX_WIDTH = 60
const GAP = 15
const BOX_TOP = 44
const BOX_HEIGHT = 40
const boxLeft = (index: number) => index * (BOX_WIDTH + GAP)
const boxMiddle = (index: number) => boxLeft(index) + BOX_WIDTH / 2

/** The last column: "new" stands out in bold as well as in its word. */
function Here({ isNew, first }: { isNew: boolean; first: boolean }) {
  if (first) return <>written</>
  return isNew ? <strong>new</strong> : <>the same</>
}

export default function PacketPath() {
  const [at, setAt] = useState(0)
  const stop = STOPS[at]
  const last = STOPS.length - 1
  const first = at === 0

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <button
          type="button"
          onClick={() => setAt(at - 1)}
          disabled={first}
          className={SECONDARY_BUTTON}
        >
          Back
        </button>
        <button
          type="button"
          onClick={() => setAt(at + 1)}
          disabled={at === last}
          className={SECONDARY_BUTTON}
        >
          Next
        </button>
        <span className="tabular-nums">
          Stop {at + 1} of {STOPS.length}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        aria-hidden="true"
        className="mx-auto h-auto w-full max-w-[480px]"
      >
        {/* The links between the boxes. The ones already crossed are heavier. */}
        {PATH.slice(1).map((box, index) => (
          <path
            key={box.name}
            d={`M${boxLeft(index) + BOX_WIDTH} ${BOX_TOP + BOX_HEIGHT / 2} h${GAP}`}
            className={index < at ? 'stroke-ink' : 'stroke-line-strong'}
            strokeWidth={index < at ? 2.5 : 1.5}
          />
        ))}

        {PATH.map((box, index) => (
          <g key={box.name}>
            {/* The box the packet is at has a heavy edge and a shaded fill. */}
            <rect
              x={boxLeft(index) + 1}
              y={BOX_TOP}
              width={BOX_WIDTH - 2}
              height={BOX_HEIGHT}
              rx="6"
              className={
                index === at
                  ? 'fill-sunken stroke-ink'
                  : 'fill-card stroke-line-strong'
              }
              strokeWidth={index === at ? 2.5 : 1.5}
            />
            <text
              x={boxMiddle(index)}
              y={BOX_TOP + 25}
              textAnchor="middle"
              className="fill-ink font-mono text-[13px] font-semibold"
            >
              {box.name}
            </text>
            <text
              x={boxMiddle(index)}
              y={BOX_TOP + BOX_HEIGHT + 17}
              textAnchor="middle"
              className="fill-muted text-[12.5px]"
            >
              {box.role}
            </text>
          </g>
        ))}

        {/* The packet: an envelope above the box it is at. */}
        <g transform={`translate(${boxMiddle(at) - 17} 8)`}>
          <rect
            width="34"
            height="24"
            rx="3"
            className="fill-series-1 stroke-ink"
            strokeWidth="1.5"
          />
          <path
            d="M1 2 L17 14 L33 2"
            className="fill-none stroke-ink"
            strokeWidth="1.5"
          />
          <path d="M17 26 v6" className="stroke-ink" strokeWidth="1.5" />
        </g>
      </svg>

      {/* <output> is read out by screen readers when its text changes. */}
      <output className="block text-sm">
        <strong>
          At {PATH[at].name}, the {PATH[at].role}.
        </strong>{' '}
        {STORY[at]}
      </output>

      {/* Tighter cells than a lesson's tables, so three columns fit a phone. */}
      <table className="text-sm [&_td]:px-2! [&_th]:px-2!">
        <thead>
          <tr>
            <th scope="col">Field</th>
            <th scope="col">Value</th>
            <th scope="col">Here</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="rowgroup" colSpan={3}>
              The frame, which goes one hop
            </th>
          </tr>
          <tr>
            <td>Source MAC</td>
            <td>{stop.sourceMac}</td>
            <td>
              <Here isNew={stop.newFrame} first={first} />
            </td>
          </tr>
          <tr>
            <td>Destination MAC</td>
            <td>{stop.destinationMac}</td>
            <td>
              <Here isNew={stop.newFrame} first={first} />
            </td>
          </tr>
        </tbody>
        {/* A second group of rows, with a heading of its own. */}
        <tbody>
          <tr>
            <th scope="rowgroup" colSpan={3}>
              The packet inside it, which goes end to end
            </th>
          </tr>
          <tr>
            <td>Source IP</td>
            <td className="tabular-nums">{SOURCE_IP}</td>
            <td>
              <Here isNew={false} first={first} />
            </td>
          </tr>
          <tr>
            <td>Destination IP</td>
            <td className="tabular-nums">{DESTINATION_IP}</td>
            <td>
              <Here isNew={false} first={first} />
            </td>
          </tr>
          <tr>
            <td>TTL</td>
            <td className="tabular-nums">{stop.ttl}</td>
            <td>
              {first ? (
                'written'
              ) : stop.newTtl ? (
                <strong>one lower</strong>
              ) : (
                'the same'
              )}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  )
}
