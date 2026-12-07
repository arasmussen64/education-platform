import { useId, useState } from 'react'
import {
  block,
  count,
  LONGEST_PREFIX,
  SHORTEST_PREFIX,
  toBits,
  toNumber,
} from './subnet.ts'

/**
 * An address and a prefix length to change, with the block they make: the
 * 32 bits split into network part and host part, and the block's facts.
 * Shown in "IP addressing and CIDR". It opens on the lesson's own worked
 * example, 10.20.30.77/27.
 *
 * A network bit and a host bit differ in three ways, never by colour alone:
 * a filled box against an empty one, a solid edge against a dashed one, and
 * a heavy line where the two parts meet.
 */

/** Addresses the lesson itself works with, so its sums can be checked here. */
const ADDRESSES = ['10.20.30.77', '10.50.77.200', '10.20.3.1', '192.168.1.130']

// The drawing, in the SVG's own units: two rows of two octets. Thirty-two
// bits in one row would be too small to read on a phone.
const WIDTH = 360
const HEIGHT = 150
const BIT = 20 // one bit's box, wide
const BIT_HEIGHT = 26
const OCTET_GAP = 16
const LEFT = (WIDTH - (16 * BIT + OCTET_GAP)) / 2
const ROW_TOPS = [24, 86]

/** Where bit number `index` (0 to 31, from the left) is drawn. */
function place(index: number) {
  const octet = Math.floor(index / 8)
  const column = octet % 2
  return {
    x: LEFT + column * (8 * BIT + OCTET_GAP) + (index % 8) * BIT,
    y: ROW_TOPS[Math.floor(octet / 2)],
  }
}

export default function SubnetExplorer() {
  const [address, setAddress] = useState(ADDRESSES[0])
  const [prefix, setPrefix] = useState(27)
  const addressId = useId()
  const prefixId = useId()

  const facts = block(address, prefix)
  const bits = toBits(toNumber(address))
  const octets = address.split('.')
  // The heavy line between the parts goes at the left edge of the first
  // host bit.
  const split = place(prefix)

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <label htmlFor={addressId} className="flex items-center gap-2">
          Address
          <select
            id={addressId}
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            className="rounded-lg border border-line-strong bg-card px-2 py-1 font-mono text-ink"
          >
            {ADDRESSES.map((choice) => (
              <option key={choice}>{choice}</option>
            ))}
          </select>
        </label>
        <label htmlFor={prefixId} className="flex items-center gap-2">
          Prefix
          <input
            id={prefixId}
            type="range"
            min={SHORTEST_PREFIX}
            max={LONGEST_PREFIX}
            step={1}
            value={prefix}
            onChange={(event) => setPrefix(Number(event.target.value))}
            aria-valuetext={`/${prefix}`}
            className="accent-ink"
          />
          <span className="w-8 font-mono tabular-nums">/{prefix}</span>
        </label>
      </div>

      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        aria-hidden="true"
        className="mx-auto h-auto w-full max-w-[480px]"
      >
        {/* Each octet's number, above its eight bits. */}
        {octets.map((octet, index) => {
          const { x, y } = place(index * 8)
          return (
            <text
              key={index}
              x={x + 4 * BIT}
              y={y - 7}
              textAnchor="middle"
              className="fill-ink font-mono text-[13px] font-semibold"
            >
              {octet}
            </text>
          )
        })}

        {bits.map((bit, index) => {
          const { x, y } = place(index)
          const isNetwork = index < prefix
          return (
            <g key={index}>
              <rect
                x={x + 1}
                y={y}
                width={BIT - 2}
                height={BIT_HEIGHT}
                rx="3"
                className={
                  isNetwork
                    ? 'fill-series-1/25 stroke-series-1'
                    : 'fill-card stroke-muted'
                }
                strokeDasharray={isNetwork ? undefined : '3 2'}
              />
              <text
                x={x + BIT / 2}
                y={y + 18}
                textAnchor="middle"
                className="fill-ink font-mono text-[13px]"
              >
                {bit}
              </text>
            </g>
          )
        })}

        {/* Where the network part ends and the host part begins. */}
        <path
          d={`M${split.x} ${split.y - 5} V${split.y + BIT_HEIGHT + 5}`}
          className="stroke-ink"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* What the two kinds of box mean. */}
        <rect
          x={LEFT + 1}
          y={128}
          width="14"
          height="14"
          rx="3"
          className="fill-series-1/25 stroke-series-1"
        />
        <text x={LEFT + 21} y={139.5} className="fill-ink text-[12px]">
          network part: {prefix} bits
        </text>
        <rect
          x={WIDTH / 2 + 9}
          y={128}
          width="14"
          height="14"
          rx="3"
          className="fill-card stroke-muted"
          strokeDasharray="3 2"
        />
        <text x={WIDTH / 2 + 29} y={139.5} className="fill-ink text-[12px]">
          host part: {facts.hostBits} bits
        </text>
      </svg>

      {/* What the picture says in words, read out when a control changes it. */}
      <p className="text-sm" aria-live="polite">
        <strong>
          {address}/{prefix}
        </strong>{' '}
        is in the block {facts.network} to {facts.broadcast}:{' '}
        {count(facts.size)} addresses, {count(facts.usable)} of them for
        machines.
      </p>

      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="text-muted">Mask</dt>
        <dd className="font-mono">{facts.mask}</dd>
        <dt className="text-muted">Addresses</dt>
        <dd>
          2 to the power of {facts.hostBits} host bits = {count(facts.size)}
        </dd>
        <dt className="text-muted">Network address</dt>
        <dd>
          <span className="font-mono">{facts.network}</span>, the first: every
          host bit 0
        </dd>
        <dt className="text-muted">Broadcast address</dt>
        <dd>
          <span className="font-mono">{facts.broadcast}</span>, the last: every
          host bit 1
        </dd>
        <dt className="text-muted">For machines</dt>
        <dd>
          <span className="font-mono">{facts.firstHost}</span> to{' '}
          <span className="font-mono">{facts.lastHost}</span>:{' '}
          {count(facts.size)} − 2 = {count(facts.usable)} on a classic network.
          A cloud keeps back more.
        </dd>
      </dl>
    </div>
  )
}
