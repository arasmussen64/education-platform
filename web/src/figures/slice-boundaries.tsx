/**
 * Where a slice cuts: the word "planet" in six boxes, each character's index
 * above it, and the seven cuts between the characters numbered underneath.
 * Shown in "Strings as sequences".
 *
 * Drawn this way because the off-by-one in `word[0:4]` goes away once the
 * numbers of a slice are seen as cuts between characters and not as
 * characters: cut 0 to cut 4 holds exactly four of them.
 */

const WORD = 'planet'
const LEFT = 36
const CELL = 48
const TOP = 60
const BOTTOM = 100

const BOX = 'fill-card stroke-ink'
const CODE = 'fill-ink font-mono text-[13px]'
const SMALL = 'fill-muted font-mono text-[12px]'
const NOTE = 'fill-muted text-[12px]'

/** The x of cut number `n`: the left edge of the character at index `n`. */
const cut = (n: number) => LEFT + n * CELL

/** A bracket under the boxes from one cut to another, with what it holds. */
function Slice(props: { from: number; to: number; code: string; is: string }) {
  const left = cut(props.from) + 3
  const right = cut(props.to) - 3
  const middle = (left + right) / 2
  return (
    <>
      <path
        d={`M${left} 140 v8 H${right} v-8`}
        className="fill-none stroke-ink"
      />
      <text x={middle} y="168" textAnchor="middle" className={CODE}>
        {props.code}
      </text>
      <text x={middle} y="186" textAnchor="middle" className={NOTE}>
        {props.is}
      </text>
    </>
  )
}

export default function SliceBoundaries() {
  return (
    <svg
      viewBox="0 0 360 196"
      aria-hidden="true"
      className="mx-auto h-auto w-full max-w-[440px]"
      strokeWidth="1.5"
    >
      <text x={LEFT} y="14" className={NOTE}>
        Each character&apos;s index, from the front and from the back
      </text>

      {[...WORD].map((letter, index) => {
        const middle = cut(index) + CELL / 2
        return (
          <g key={index}>
            <text x={middle} y="34" textAnchor="middle" className={CODE}>
              {index}
            </text>
            <text x={middle} y="52" textAnchor="middle" className={SMALL}>
              {index - WORD.length}
            </text>
            <rect
              x={cut(index)}
              y={TOP}
              width={CELL}
              height={BOTTOM - TOP}
              className={BOX}
            />
            <text
              x={middle}
              y="87"
              textAnchor="middle"
              className="fill-ink font-mono text-[20px]"
            >
              {letter}
            </text>
          </g>
        )
      })}

      {/* The cuts: one before each character, and one after the last. */}
      {Array.from({ length: WORD.length + 1 }, (_, n) => (
        <g key={n}>
          <path d={`M${cut(n)} ${BOTTOM} v8`} className="stroke-ink" />
          <text x={cut(n)} y="122" textAnchor="middle" className={CODE}>
            {n}
          </text>
        </g>
      ))}
      <text x={LEFT + 14} y="122" className={NOTE}>
        cuts
      </text>

      <Slice from={0} to={4} code="word[0:4]" is="cut 0 to cut 4: plan" />
      <Slice from={4} to={6} code="word[-2:]" is="the last two: et" />
    </svg>
  )
}
