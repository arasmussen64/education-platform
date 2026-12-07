/**
 * Two indexes into a list of lists, read from the outside in: `seats[1]` is
 * a whole row, and `[0]` then picks one cell of that row. Shown in "Nested
 * data".
 *
 * Drawn as the lesson's own seat grid, rows as boxes inside the outer box,
 * because the usual slip is to read `seats[1][0]` as "column 1, row 0": the
 * picture ties the first index to a row before the second one is used.
 */

const SEATS = [
  ['A1', 'A2', 'A3'],
  ['B1', 'B2', 'B3'],
]
const LEFT = 116
const CELL = 64
const GAP = 6
const ROW_TOP = [44, 98]

const OUTER = 'fill-none stroke-line-strong'
const ROW = 'fill-none stroke-ink'
const CELL_BOX = 'fill-card stroke-ink'
const CODE = 'fill-ink font-mono text-[13px]'
const SMALL = 'fill-muted font-mono text-[12px]'
const NOTE = 'fill-ink text-[12px]'

const cellX = (column: number) => LEFT + column * (CELL + GAP)

export default function GridIndex() {
  return (
    <svg
      viewBox="0 0 360 208"
      aria-hidden="true"
      className="mx-auto h-auto w-full max-w-[440px]"
      strokeWidth="1.5"
    >
      {/* The outer list: one box holding the two rows. */}
      <rect x="100" y="30" width="238" height="124" rx="8" className={OUTER} />

      {/* The position inside a row, over each column. */}
      {[0, 1, 2].map((column) => (
        <text
          key={column}
          x={cellX(column) + CELL / 2}
          y="20"
          textAnchor="middle"
          className={SMALL}
        >
          [{column}]
        </text>
      ))}

      {SEATS.map((row, rowIndex) => {
        const top = ROW_TOP[rowIndex]
        const picked = rowIndex === 1
        return (
          <g key={rowIndex}>
            <text x="12" y={top + 26} className={picked ? CODE : SMALL}>
              seats[{rowIndex}]
            </text>
            {/* The row is a list of its own: a box round its cells. */}
            <rect
              x={LEFT - 8}
              y={top - 6}
              width="222"
              height="52"
              rx="6"
              className={ROW}
              strokeWidth={picked ? 2.5 : 1}
              strokeDasharray={picked ? undefined : '4 4'}
            />
            {row.map((seat, column) => {
              const chosen = picked && column === 0
              return (
                <g key={seat}>
                  <rect
                    x={cellX(column)}
                    y={top}
                    width={CELL}
                    height="40"
                    rx="4"
                    className={chosen ? 'fill-sunken stroke-ink' : CELL_BOX}
                    strokeWidth={chosen ? 2.5 : 1.5}
                  />
                  <text
                    x={cellX(column) + CELL / 2}
                    y={top + 25}
                    textAnchor="middle"
                    className={`${CODE} ${chosen ? 'font-semibold' : ''}`}
                  >
                    {seat}
                  </text>
                </g>
              )
            })}
          </g>
        )
      })}

      <text x="12" y="178" className={NOTE}>
        <tspan className="font-mono">seats[1]</tspan> is the whole second row, a
        list.
      </text>
      <text x="12" y="198" className={NOTE}>
        <tspan className="font-mono">seats[1][0]</tspan> is that row&apos;s
        first cell: B1.
      </text>
    </svg>
  )
}
