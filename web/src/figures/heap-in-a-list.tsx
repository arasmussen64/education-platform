/**
 * A heap as a tree kept in a list: the lesson's `[8, 12, 19, 47, 25, 31]`
 * drawn both ways, with each node's index beside it, and one family picked
 * out to show the rule: the children of index 1 are at indexes 3 and 4.
 * Shown in "Trees and heaps".
 *
 * Drawn as the tree over the list because the lesson asks the reader to
 * "read the list as a tree, level by level": the indexes on the nodes are
 * the link between the two pictures. The picked-out family has thicker
 * edges in both, so it can be found without colour.
 */

const HEAP = [8, 12, 19, 47, 25, 31]
/** Where each index sits in the tree: level by level, left to right. */
const NODES: [number, number][] = [
  [180, 30],
  [104, 78],
  [256, 78],
  [60, 126],
  [148, 126],
  [212, 126],
]
/** The family the figure points at: a parent and its two children. */
const PARENT = 1
const CHILDREN = [2 * PARENT + 1, 2 * PARENT + 2]
const FAMILY = [PARENT, ...CHILDREN]

const LEFT = 30
const CELL = 50
const LIST_TOP = 168

const VALUE = 'fill-ink font-mono text-[13px]'
const INDEX = 'fill-muted text-[11px] tabular-nums'
const NOTE = 'fill-ink text-[12px]'

const cellMiddle = (index: number) => LEFT + index * CELL + CELL / 2

export default function HeapInAList() {
  return (
    <svg
      viewBox="0 0 360 272"
      aria-hidden="true"
      className="mx-auto h-auto w-full max-w-[440px]"
      strokeWidth="1.5"
    >
      {/* The tree's edges: index i to 2i + 1 and 2i + 2. */}
      {HEAP.map((_, child) => {
        if (child === 0) return null
        const parent = Math.floor((child - 1) / 2)
        const [x1, y1] = NODES[parent]
        const [x2, y2] = NODES[child]
        return (
          <path
            key={child}
            d={`M${x1} ${y1} L${x2} ${y2}`}
            className="stroke-ink"
            strokeWidth={parent === PARENT ? 3 : 1.5}
          />
        )
      })}

      {HEAP.map((value, index) => {
        const [x, y] = NODES[index]
        const picked = FAMILY.includes(index)
        // The index goes on the outer side of the node, clear of the edges.
        const left = x < 180
        return (
          <g key={index}>
            <circle
              cx={x}
              cy={y}
              r="17"
              className={
                picked ? 'fill-sunken stroke-ink' : 'fill-card stroke-ink'
              }
              strokeWidth={picked ? 3 : 1.5}
            />
            <text x={x} y={y + 5} textAnchor="middle" className={VALUE}>
              {value}
            </text>
            <text
              x={left ? x - 23 : x + 23}
              y={y + 4}
              textAnchor={left ? 'end' : 'start'}
              className={INDEX}
            >
              index {index}
            </text>
          </g>
        )
      })}

      {/* The same six values as the list heapq keeps. */}
      {HEAP.map((value, index) => {
        const picked = FAMILY.includes(index)
        return (
          <g key={index}>
            <rect
              x={LEFT + index * CELL}
              y={LIST_TOP}
              width={CELL}
              height="34"
              className={
                picked ? 'fill-sunken stroke-ink' : 'fill-card stroke-ink'
              }
            />
            <text
              x={cellMiddle(index)}
              y={LIST_TOP + 22}
              textAnchor="middle"
              className={VALUE}
            >
              {value}
            </text>
            <text
              x={cellMiddle(index)}
              y={LIST_TOP + 49}
              textAnchor="middle"
              className={INDEX}
            >
              {index}
            </text>
          </g>
        )
      })}

      {/* From the parent's place in the list to its children's. */}
      {CHILDREN.map((child) => {
        const from = cellMiddle(PARENT)
        const to = cellMiddle(child)
        return (
          <path
            key={child}
            d={`M${from} ${LIST_TOP + 56} Q${(from + to) / 2} ${LIST_TOP + 56 + (to - from) / 5} ${to} ${LIST_TOP + 56}`}
            className="fill-none stroke-ink"
            strokeWidth="2"
          />
        )
      })}

      <text x="12" y="264" className={NOTE}>
        Index 1&apos;s children: 2 × 1 + 1 = 3 and 2 × 1 + 2 = 4.
      </text>
    </svg>
  )
}
