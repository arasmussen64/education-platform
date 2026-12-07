/**
 * Binary search halving what is left: the lesson's shelf of 13 parcels and
 * its search for 196, one row for each of the four rounds. Shown in
 * "Sorting and searching".
 *
 * Drawn as the same shelf four times, with the positions still in play as
 * solid boxes and the ones ruled out as dashed outlines, because the
 * lesson's table gives `lo`, `hi` and `mid` as numbers and the thing to see
 * is the size of the range: 13, then 6, then 2, then 1.
 */

const ITEMS = [104, 117, 123, 138, 150, 162, 175, 181, 196, 203, 219, 224, 240]

/** The rounds of the search for 196, as the lesson's table has them. */
const ROUNDS = [
  { lo: 0, hi: 12, mid: 6, says: 'too small, so look right' },
  { lo: 7, hi: 12, mid: 9, says: 'too large, so look left' },
  { lo: 7, hi: 8, mid: 7, says: 'too small, so look right' },
  { lo: 8, hi: 8, mid: 8, says: 'found' },
]

const LEFT = 11
const CELL = 26

const SMALL = 'fill-muted text-[11px] tabular-nums'
const VALUE = 'fill-ink font-mono text-[11px]'
const NOTE = 'fill-ink text-[12px]'

const cellX = (index: number) => LEFT + index * CELL

export default function BinarySearchHalving() {
  return (
    <svg
      viewBox="0 0 360 250"
      aria-hidden="true"
      className="mx-auto h-auto w-full max-w-[440px]"
      strokeWidth="1.5"
    >
      {/* The shelf, with each parcel's index over it. */}
      {ITEMS.map((item, index) => (
        <g key={item}>
          <text
            x={cellX(index) + CELL / 2}
            y="12"
            textAnchor="middle"
            className={SMALL}
          >
            {index}
          </text>
          <rect
            x={cellX(index)}
            y="18"
            width={CELL}
            height="26"
            className="fill-card stroke-ink"
          />
          <text
            x={cellX(index) + CELL / 2}
            y="35"
            textAnchor="middle"
            className={VALUE}
          >
            {item}
          </text>
        </g>
      ))}

      {ROUNDS.map((round, number) => {
        const top = 62 + number * 48
        return (
          <g key={number}>
            {ITEMS.map((item, index) => {
              const inPlay = index >= round.lo && index <= round.hi
              const isMid = index === round.mid
              return (
                <rect
                  key={item}
                  x={cellX(index) + 2}
                  y={top}
                  width={CELL - 4}
                  height="16"
                  rx="2"
                  className={
                    isMid
                      ? 'fill-ink stroke-ink'
                      : inPlay
                        ? 'fill-card stroke-ink'
                        : 'fill-none stroke-muted'
                  }
                  strokeDasharray={inPlay ? undefined : '2 3'}
                />
              )
            })}
            <text x={LEFT} y={top + 32} className={NOTE}>
              Round {number + 1}: index {round.mid} holds {ITEMS[round.mid]},{' '}
              {round.says}.
            </text>
          </g>
        )
      })}
    </svg>
  )
}
