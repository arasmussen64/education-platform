import { useId, useState } from 'react'
import {
  counts,
  KEYS,
  moved,
  nodeName,
  ring,
  VIRTUAL_POINTS,
  type Placement,
} from './ring.ts'

/**
 * 1,000 sample keys placed on 3 to 8 nodes, three ways, and how many change
 * node when one more node joins. Shown in "Partitioning", under "Virtual
 * nodes": `hash mod N` moves about four keys in five going from 4 nodes to
 * 5; a ring with one point a node moves fewer, all to the newcomer, but the
 * shares are lopsided and the newcomer relieves one neighbour; a ring with
 * 64 points a node moves about a fifth and keeps the shares close to even.
 *
 * The bars and their numbers are HTML, not SVG text, so they stay readable
 * on a phone; the ring beside them is a small drawing, and everything it
 * shows is also said in words underneath. Colour only repeats the choice of
 * placement, which the radio buttons name.
 */

const PLACEMENTS: { id: Placement; label: string; bar: string }[] = [
  { id: 'mod', label: 'hash mod N', bar: 'bg-series-1' },
  { id: 'ring', label: 'a ring, 1 point a node', bar: 'bg-series-2' },
  {
    id: 'vnodes',
    label: `a ring, ${VIRTUAL_POINTS} points a node`,
    bar: 'bg-series-3',
  },
]

// The ring drawing, in the SVG's own units.
const SIZE = 200
const CENTRE = SIZE / 2
const RADIUS = 70
const TOP = 2 ** 32

/** Where a point at `at` (0 to 2³²) sits on the circle, from the top, clockwise. */
function onCircle(at: number, radius: number): [number, number] {
  const angle = (at / TOP) * 2 * Math.PI
  return [CENTRE + radius * Math.sin(angle), CENTRE - radius * Math.cos(angle)]
}

export default function HashRing() {
  const [nodes, setNodes] = useState(5)
  const [placement, setPlacement] = useState<Placement>('mod')
  const nodesId = useId()
  const groupName = useId()

  const shares = counts(placement, nodes)
  const changed = moved(placement, nodes)
  const largest = Math.max(...shares)
  const even = KEYS / nodes
  // The bars' scale: room for the largest share and for the even share.
  const scale = Math.max(largest, even) * 1.1
  const chosen = PLACEMENTS.find((p) => p.id === placement)!
  const points =
    placement === 'mod'
      ? []
      : ring(nodes, placement === 'ring' ? 1 : VIRTUAL_POINTS)

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <label htmlFor={nodesId} className="flex items-center gap-2">
          Nodes
          <input
            id={nodesId}
            type="range"
            min={3}
            max={8}
            step={1}
            value={nodes}
            onChange={(event) => setNodes(Number(event.target.value))}
            aria-valuetext={`${nodes} nodes`}
            className="accent-ink"
          />
          <span className="w-4 tabular-nums">{nodes}</span>
        </label>
        <fieldset className="flex flex-wrap gap-x-4 gap-y-1">
          <legend className="sr-only">How keys are placed</legend>
          {PLACEMENTS.map((p) => (
            <label key={p.id} className="flex items-center gap-1.5">
              <input
                type="radio"
                name={groupName}
                value={p.id}
                checked={placement === p.id}
                onChange={() => setPlacement(p.id)}
                className="accent-ink"
              />
              {p.label}
            </label>
          ))}
        </fieldset>
      </div>

      <div className="flex flex-wrap items-start gap-4">
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          aria-hidden="true"
          className="h-auto w-40 shrink-0"
        >
          <circle
            cx={CENTRE}
            cy={CENTRE}
            r={RADIUS}
            fill="none"
            className="stroke-line-strong"
            strokeWidth="2"
          />
          {placement === 'mod' ? (
            <text
              x={CENTRE}
              y={CENTRE + 5}
              textAnchor="middle"
              className="fill-muted text-[14px]"
            >
              no ring
            </text>
          ) : (
            points.map((p, i) => {
              const [x, y] = onCircle(p.at, RADIUS)
              const [lx, ly] = onCircle(p.at, RADIUS + 18)
              return placement === 'ring' ? (
                <g key={i}>
                  <circle cx={x} cy={y} r={5} className="fill-series-2" />
                  <text
                    x={lx}
                    y={ly + 5}
                    textAnchor="middle"
                    className="fill-ink text-[14px]"
                  >
                    {nodeName(p.node)}
                  </text>
                </g>
              ) : (
                <circle key={i} cx={x} cy={y} r={2} className="fill-series-3" />
              )
            })
          )}
        </svg>

        <ul className="min-w-[14rem] flex-1 space-y-1 text-sm">
          {shares.map((share, n) => (
            <li key={n} className="flex items-center gap-2">
              <span className="w-8 shrink-0">{nodeName(n)}</span>
              <span className="relative h-4 flex-1">
                <span
                  className={`absolute inset-y-0 left-0 ${chosen.bar}`}
                  style={{ width: `${(100 * share) / scale}%` }}
                />
                {/* The even share, the same mark on every row. */}
                <span
                  className="absolute inset-y-[-2px] border-l-2 border-dashed border-ink"
                  style={{ left: `${(100 * even) / scale}%` }}
                />
              </span>
              <span className="w-10 shrink-0 text-right tabular-nums">
                {share}
              </span>
            </li>
          ))}
          <li className="text-muted">
            Dashed line: an even share, {Math.round(even)} keys each.
          </li>
        </ul>
      </div>

      <p className="text-sm tabular-nums" aria-live="polite">
        <strong>
          {nodes - 1} nodes to {nodes}, {chosen.label}:
        </strong>{' '}
        {changed} of 1,000 keys changed node. The busiest node holds {largest}{' '}
        keys, against an even share of {Math.round(even)}.
      </p>
    </div>
  )
}
