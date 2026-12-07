/**
 * A matrix times a vector as its columns combined: with the lesson's
 * `A = [[3, 1], [0, 2]]`, the vector `[2, 1]` lands on 2 of the first column
 * plus 1 of the second, which is `[7, 2]`. Shown in "Matrices as
 * transformations".
 *
 * Drawn on a grid with the columns laid tip to tail, because "2 times the
 * first column plus 1 times the second" is a walk you can follow with a
 * finger, and it ends where the thick arrow, `A @ [2, 1]`, ends.
 */

/** Pixels for one unit of the grid, and where the origin sits. */
const UNIT = 44
const ORIGIN_X = 26
const ORIGIN_Y = 152

const px = (x: number) => ORIGIN_X + x * UNIT
const py = (y: number) => ORIGIN_Y - y * UNIT

const GRID = 'stroke-line'
const AXIS = 'stroke-line-strong'
const CODE = 'fill-ink font-mono text-[12px]'
const NOTE = 'fill-ink text-[12px]'
const TICK = 'fill-muted text-[11px] tabular-nums'

/** An arrow from one grid point to another. */
function Arrow(props: {
  from: [number, number]
  to: [number, number]
  thick?: boolean
  /** Dashed, and with no head: it ends where the thick arrow does. */
  dashed?: boolean
}) {
  const [x1, y1] = props.from
  const [x2, y2] = props.to
  return (
    <path
      d={`M${px(x1)} ${py(y1)} L${px(x2)} ${py(y2)}`}
      className="fill-none stroke-ink"
      strokeWidth={props.thick ? 3 : 1.5}
      strokeDasharray={props.dashed ? '5 4' : undefined}
      markerEnd={
        props.dashed
          ? undefined
          : `url(#matrix-columns-${props.thick ? 'thick' : 'thin'})`
      }
    />
  )
}

export default function MatrixColumns() {
  return (
    <svg
      viewBox="0 0 360 204"
      aria-hidden="true"
      className="mx-auto h-auto w-full max-w-[440px]"
    >
      <defs>
        <marker
          id="matrix-columns-thin"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto"
        >
          <path d="M0 0 L10 5 L0 10 z" className="fill-ink" />
        </marker>
        <marker
          id="matrix-columns-thick"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="3.6"
          markerHeight="3.6"
          orient="auto"
        >
          <path d="M0 0 L10 5 L0 10 z" className="fill-ink" />
        </marker>
      </defs>

      {/* The grid, one line for each whole number. */}
      {Array.from({ length: 8 }, (_, x) => (
        <g key={x}>
          <path
            d={`M${px(x)} ${py(0)} V${py(3)}`}
            className={x === 0 ? AXIS : GRID}
          />
          <text x={px(x)} y={py(0) + 15} textAnchor="middle" className={TICK}>
            {x}
          </text>
        </g>
      ))}
      {[0, 1, 2, 3].map((y) => (
        <g key={y}>
          <path
            d={`M${px(0)} ${py(y)} H${px(7)}`}
            className={y === 0 ? AXIS : GRID}
          />
          {y > 0 && (
            <text x={px(0) - 8} y={py(y) + 4} textAnchor="end" className={TICK}>
              {y}
            </text>
          )}
        </g>
      ))}

      {/* The second column, where [0, 1] lands. */}
      <Arrow from={[0, 0]} to={[1, 2]} />
      {/* Two of the first column, where [1, 0] lands, end to end... */}
      <Arrow from={[0, 0]} to={[3, 0]} />
      <Arrow from={[3, 0]} to={[6, 0]} />
      {/* ...and then one of the second column, moved to start there. */}
      <Arrow from={[6, 0]} to={[7, 2]} dashed />

      {/* The answer, drawn last so it sits on top: where A sends [2, 1]. */}
      <Arrow from={[0, 0]} to={[7, 2]} thick />

      <text x={px(0) + 8} y={py(3) + 14} className={NOTE}>
        second column
      </text>
      <text x={px(0) + 8} y={py(3) + 30} className={CODE}>
        [1, 2]
      </text>
      <text x={px(7)} y={py(2) - 30} textAnchor="end" className={CODE}>
        A @ [2, 1]
      </text>
      <text x={px(7)} y={py(2) - 15} textAnchor="end" className={CODE}>
        = [7, 2]
      </text>
      <text x={px(6) - 8} y={py(0.45)} textAnchor="end" className={NOTE}>
        then 1 × second column
      </text>
      <text x={px(3)} y={py(0) + 34} textAnchor="middle" className={NOTE}>
        2 × first column <tspan className="font-mono">[3, 0]</tspan>
      </text>
      <text x={px(3)} y={py(0) + 49} textAnchor="middle" className={NOTE}>
        takes you to [6, 0]
      </text>
    </svg>
  )
}
