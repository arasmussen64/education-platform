/**
 * Which way an axis goes in a NumPy array: on the lesson's `week`, shape
 * (2, 3), `axis=0` runs down the rows and leaves one value for each column;
 * `axis=1` runs across the columns and leaves one for each row. Shown in
 * "NumPy arrays".
 *
 * Drawn as the grid with its answers set in the margins, where a
 * spreadsheet would put totals: the three sums sit under their columns and
 * the two maximums beside their rows, so the shape of each answer is seen
 * and not worked out.
 */

const WEEK = [
  [18.5, 21.0, 19.5],
  [12.0, 14.5, 13.0],
]
/** week.sum(axis=0) and week.max(axis=1), as the lesson prints them. */
const COLUMN_SUMS = [30.5, 35.5, 32.5]
const ROW_MAXES = [21.0, 14.5]

const LEFT = 70
const TOP = 52
const WIDTH = 62
const HEIGHT = 36

const CELL = 'fill-card stroke-ink'
const ANSWER = 'fill-sunken stroke-ink'
const ARROW = 'fill-none stroke-ink'
const VALUE = 'fill-ink font-mono text-[13px] tabular-nums'
const NOTE = 'fill-muted text-[12px]'
const LINE = 'fill-ink text-[12px]'

const columnX = (column: number) => LEFT + column * WIDTH
const rowY = (row: number) => TOP + row * HEIGHT

function Box(props: { x: number; y: number; value: number; answer?: boolean }) {
  return (
    <>
      <rect
        x={props.x}
        y={props.y}
        width={props.answer ? WIDTH - 8 : WIDTH}
        height={props.answer ? HEIGHT - 6 : HEIGHT}
        rx={props.answer ? 6 : 0}
        className={props.answer ? ANSWER : CELL}
        strokeDasharray={props.answer ? '4 3' : undefined}
      />
      <text
        x={props.x + (props.answer ? WIDTH - 8 : WIDTH) / 2}
        y={props.y + (props.answer ? 20 : 23)}
        textAnchor="middle"
        className={VALUE}
      >
        {props.value.toFixed(1)}
      </text>
    </>
  )
}

export default function ArrayAxes() {
  const right = columnX(3)
  const bottom = rowY(2)
  return (
    <svg
      viewBox="0 0 360 232"
      aria-hidden="true"
      className="mx-auto h-auto w-full max-w-[440px]"
      strokeWidth="1.5"
    >
      <defs>
        <marker
          id="array-axes-arrow"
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

      {/* The two directions. */}
      <text x={LEFT} y="18" className={NOTE}>
        axis 1: across the columns
      </text>
      <path
        d={`M${LEFT} 34 H${right}`}
        className={ARROW}
        markerEnd="url(#array-axes-arrow)"
      />
      <text x="8" y={TOP + 16} className={NOTE}>
        axis 0:
      </text>
      <text x="8" y={TOP + 32} className={NOTE}>
        down
      </text>
      <text x="8" y={TOP + 48} className={NOTE}>
        the rows
      </text>
      <path
        d={`M58 ${TOP} V${bottom}`}
        className={ARROW}
        markerEnd="url(#array-axes-arrow)"
      />

      {/* The array. */}
      {WEEK.map((row, r) =>
        row.map((value, c) => (
          <Box key={`${r}-${c}`} x={columnX(c)} y={rowY(r)} value={value} />
        )),
      )}

      {/* One answer beside each row. */}
      {ROW_MAXES.map((value, r) => (
        <g key={r}>
          <path
            d={`M${right + 4} ${rowY(r) + HEIGHT / 2} h22`}
            className={ARROW}
            markerEnd="url(#array-axes-arrow)"
          />
          <Box x={right + 30} y={rowY(r) + 3} value={value} answer />
        </g>
      ))}

      {/* One answer under each column. */}
      {COLUMN_SUMS.map((value, c) => (
        <g key={c}>
          <path
            d={`M${columnX(c) + WIDTH / 2} ${bottom + 4} v16`}
            className={ARROW}
            markerEnd="url(#array-axes-arrow)"
          />
          <Box x={columnX(c) + 4} y={bottom + 24} value={value} answer />
        </g>
      ))}

      <text x="8" y="196" className={LINE}>
        <tspan className="font-mono">week.sum(axis=0)</tspan>: down, one sum per
        column.
      </text>
      <text x="8" y="216" className={LINE}>
        <tspan className="font-mono">week.max(axis=1)</tspan>: across, one
        maximum per row.
      </text>
    </svg>
  )
}
