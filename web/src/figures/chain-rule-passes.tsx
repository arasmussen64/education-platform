/**
 * The chain rule as two passes over one chain, for the lesson's
 * `y = log(x² + 3)` at `x = 1`: the forward pass carries values down
 * through the links, and the backward pass carries a running product of
 * local derivatives back up. Shown in "The chain rule".
 *
 * Drawn as a column, values in rounded boxes and links in square ones, with
 * each link's local derivative beside it and the running product beside
 * each value: the place a number is written says what it's the derivative
 * with respect to, which is the part words make hard.
 */

const VALUE = 'fill-card stroke-ink'
const LINK = 'fill-sunken stroke-ink'
const ARROW = 'fill-none stroke-ink'
const CODE = 'fill-ink font-mono text-[12px]'
const NOTE = 'fill-muted text-[12px]'
const HEAD = 'fill-ink text-[12px] font-semibold'

/** The chain from top to bottom: a value, a link, a value, and so on. */
const VALUES = [
  { text: 'x = 1', slope: 'dy/dx = 0.5' },
  { text: 'u = 1', slope: 'dy/du = 0.25' },
  { text: 'v = 4', slope: 'dy/dv = 0.25' },
  { text: 'y = 1.386', slope: 'dy/dy = 1' },
]
const LINKS = [
  { text: 'square', local: '× 2x = 2' },
  { text: 'add 3', local: '× 1' },
  { text: 'log', local: '× 1/v = 0.25' },
]

const BOX_LEFT = 84
const BOX_WIDTH = 100
const MIDDLE = BOX_LEFT + BOX_WIDTH / 2
const SIDE = BOX_LEFT + BOX_WIDTH + 12
const STEP = 36
const FIRST = 38

export default function ChainRulePasses() {
  const last = FIRST + 6 * STEP
  return (
    <svg
      viewBox="0 0 360 296"
      aria-hidden="true"
      className="mx-auto h-auto w-full max-w-[440px]"
      strokeWidth="1.5"
    >
      <defs>
        <marker
          id="chain-rule-passes-arrow"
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

      {/* Forward: down the left. */}
      <text x="40" y="14" textAnchor="middle" className={HEAD}>
        forward
      </text>
      <text x="40" y="29" textAnchor="middle" className={NOTE}>
        the values
      </text>
      <path
        d={`M40 ${FIRST} V${last + 26}`}
        className={ARROW}
        markerEnd="url(#chain-rule-passes-arrow)"
      />

      {/* Backward: up the right. */}
      <text x="322" y="14" textAnchor="middle" className={HEAD}>
        backward
      </text>
      <text x="322" y="29" textAnchor="middle" className={NOTE}>
        the slopes
      </text>
      <path
        d={`M340 ${last + 26} V${FIRST}`}
        className={ARROW}
        markerEnd="url(#chain-rule-passes-arrow)"
      />

      {/* The line the boxes hang on. */}
      <path d={`M${MIDDLE} ${FIRST + 10} V${last + 10}`} className={ARROW} />

      {VALUES.map((value, index) => {
        const y = FIRST + index * 2 * STEP
        return (
          <g key={value.text}>
            <rect
              x={BOX_LEFT}
              y={y}
              width={BOX_WIDTH}
              height="26"
              rx="13"
              className={VALUE}
            />
            <text x={MIDDLE} y={y + 17} textAnchor="middle" className={CODE}>
              {value.text}
            </text>
            <text x={SIDE} y={y + 17} className={`${CODE} font-semibold`}>
              {value.slope}
            </text>
          </g>
        )
      })}

      {LINKS.map((link, index) => {
        const y = FIRST + STEP + index * 2 * STEP
        return (
          <g key={link.text}>
            <rect
              x={BOX_LEFT + 10}
              y={y}
              width={BOX_WIDTH - 20}
              height="26"
              className={LINK}
            />
            <text
              x={MIDDLE}
              y={y + 17}
              textAnchor="middle"
              className="fill-ink text-[12px]"
            >
              {link.text}
            </text>
            <text
              x={SIDE}
              y={y + 17}
              className="fill-muted font-mono text-[12px]"
            >
              {link.local}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
