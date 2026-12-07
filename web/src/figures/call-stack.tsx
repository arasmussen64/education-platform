/**
 * The call stack growing and shrinking, at the three moments the lesson's
 * program prints a line: `total` running, `add_tax` running on top of a
 * paused `total`, and `total` carrying on once `add_tax` has returned 12.
 * Shown in "Scope and the call stack".
 *
 * Drawn as three piles side by side, oldest at the bottom, because "a frame
 * appears and is removed" is a change over time: one pile can't show it.
 * Each frame lists its own variables, so the two `price`s are seen apart.
 */

const FRAME = 'fill-card stroke-ink'
const BASE = 'fill-sunken stroke-ink'
const GONE = 'fill-none stroke-muted'
const NAME = 'fill-ink text-[12px] font-semibold'
const CODE = 'fill-ink font-mono text-[12px]'
const NOTE = 'fill-muted text-[12px]'

const WIDTH = 108

/** One frame: the function's name, then up to two lines about it. */
function Frame(props: {
  x: number
  y: number
  name: string
  lines: { text: string; code?: boolean }[]
}) {
  return (
    <>
      <rect
        x={props.x}
        y={props.y}
        width={WIDTH}
        height="56"
        rx="6"
        className={FRAME}
      />
      <text x={props.x + 8} y={props.y + 17} className={NAME}>
        {props.name}
      </text>
      {props.lines.map((line, index) => (
        <text
          key={index}
          x={props.x + 8}
          y={props.y + 33 + index * 15}
          className={line.code ? CODE : NOTE}
        >
          {line.text}
        </text>
      ))}
    </>
  )
}

/** The bottom of every pile: the program that made the first call. */
function Program({ x }: { x: number }) {
  return (
    <>
      <rect x={x} y="176" width={WIDTH} height="26" rx="6" className={BASE} />
      <text x={x + WIDTH / 2} y="193" textAnchor="middle" className={NOTE}>
        the program
      </text>
    </>
  )
}

const COLUMNS = [8, 126, 244]

export default function CallStack() {
  const [first, second, third] = COLUMNS
  return (
    <svg
      viewBox="0 0 360 210"
      aria-hidden="true"
      className="mx-auto h-auto w-full max-w-[440px]"
      strokeWidth="1.5"
    >
      {/* What the program has just printed at each moment. */}
      {['1. total starts', '2. add_tax starts', '3. total carries on'].map(
        (moment, index) => (
          <text key={moment} x={COLUMNS[index]} y="16" className={NOTE}>
            {moment}
          </text>
        ),
      )}

      {/* 1: total has been called. */}
      <Program x={first} />
      <Frame
        x={first}
        y={116}
        name="total"
        lines={[{ text: 'price = 10', code: true }]}
      />

      {/* 2: total waits in the middle of a line; add_tax is on top. */}
      <Program x={second} />
      <Frame
        x={second}
        y={116}
        name="total"
        lines={[
          { text: 'price = 10', code: true },
          { text: 'paused, waiting' },
        ]}
      />
      <Frame
        x={second}
        y={56}
        name="add_tax"
        lines={[{ text: 'price = 10', code: true }]}
      />

      {/* 3: add_tax's frame is gone; total has its answer. */}
      <Program x={third} />
      <Frame
        x={third}
        y={116}
        name="total"
        lines={[
          { text: 'price = 10', code: true },
          { text: 'result = 24', code: true },
        ]}
      />
      <rect
        x={third}
        y="56"
        width={WIDTH}
        height="56"
        rx="6"
        className={GONE}
        strokeDasharray="4 4"
      />
      <text x={third + 8} y="80" className={NOTE}>
        add_tax returned
      </text>
      <text x={third + 8} y="96" className={NOTE}>
        12: frame gone
      </text>
    </svg>
  )
}
