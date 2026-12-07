/**
 * An `if`/`elif`/`else` chain as one path taken: with `score = 95` the first
 * test is True, its block runs, and the tests below it are never asked.
 * Shown in "if, elif and else".
 *
 * Drawn as the questions in a column, top to bottom, since the order is the
 * whole point. The path the program takes is a thick line; everything it
 * skips is dashed, so the difference doesn't rest on colour.
 */

const TAKEN = 'fill-card stroke-ink'
const SKIPPED = 'fill-none stroke-muted'
const CODE = 'fill-ink font-mono text-[12px]'
const CODE_SKIPPED = 'fill-muted font-mono text-[12px]'
const LABEL = 'fill-muted text-[12px]'
const NOTE = 'fill-ink text-[12px]'

const DASH = '4 4'

/** A test on the left and, to its right, the block it guards. */
function Branch(props: {
  y: number
  test: string
  block: string
  taken: boolean
  /** The word on the arrow from the test to its block. */
  answer?: string
}) {
  const { y, taken } = props
  const box = taken ? TAKEN : SKIPPED
  const code = taken ? CODE : CODE_SKIPPED
  const dash = taken ? undefined : DASH
  return (
    <>
      <rect
        x="16"
        y={y}
        width="150"
        height="36"
        rx="18"
        className={box}
        strokeWidth={taken ? 2.5 : 1.5}
        strokeDasharray={dash}
      />
      <text x="91" y={y + 22} textAnchor="middle" className={code}>
        {props.test}
      </text>
      <path
        d={`M166 ${y + 18} H204`}
        className={taken ? 'stroke-ink' : 'stroke-muted'}
        strokeWidth={taken ? 2.5 : 1.5}
        strokeDasharray={dash}
        markerEnd={`url(#elif-chain-${taken ? 'taken' : 'skipped'})`}
      />
      {props.answer && (
        <text x="184" y={y + 11} textAnchor="middle" className={LABEL}>
          {props.answer}
        </text>
      )}
      <rect
        x="206"
        y={y}
        width="146"
        height="36"
        rx="6"
        className={box}
        strokeWidth={taken ? 2.5 : 1.5}
        strokeDasharray={dash}
      />
      <text x="279" y={y + 22} textAnchor="middle" className={code}>
        {props.block}
      </text>
    </>
  )
}

export default function ElifChain() {
  return (
    <svg
      viewBox="0 0 360 292"
      aria-hidden="true"
      className="mx-auto h-auto w-full max-w-[440px]"
      strokeWidth="1.5"
      // As in the lesson's code: ">=" stays two characters.
      style={{ fontVariantLigatures: 'none' }}
    >
      <defs>
        <marker
          id="elif-chain-taken"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="5"
          markerHeight="5"
          orient="auto"
        >
          <path d="M0 0 L10 5 L0 10 z" className="fill-ink" stroke="none" />
        </marker>
        <marker
          id="elif-chain-skipped"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto"
        >
          <path d="M0 0 L10 5 L0 10 z" className="fill-muted" stroke="none" />
        </marker>
      </defs>

      {/* The value the chain is asked about. */}
      <text x="91" y="18" textAnchor="middle" className={CODE}>
        score = 95
      </text>
      <path
        d="M91 26 V52"
        className="stroke-ink"
        strokeWidth="2.5"
        markerEnd="url(#elif-chain-taken)"
      />

      <Branch
        y={54}
        test="score >= 90 ?"
        block={'print("Top marks")'}
        answer="True"
        taken
      />

      {/* Only a False here would lead on down the chain. */}
      <path
        d="M91 90 V126"
        className="stroke-muted"
        strokeDasharray={DASH}
        markerEnd="url(#elif-chain-skipped)"
      />
      <text x="99" y="113" className={LABEL}>
        False
      </text>
      <Branch
        y={128}
        test="score >= 60 ?"
        block={'print("Pass")'}
        answer="True"
        taken={false}
      />

      <path
        d="M91 164 V200"
        className="stroke-muted"
        strokeDasharray={DASH}
        markerEnd="url(#elif-chain-skipped)"
      />
      <text x="99" y="187" className={LABEL}>
        False
      </text>
      <Branch y={202} test="else" block={'print("Try again")'} taken={false} />

      <text x="16" y="262" className={NOTE}>
        The first test is True, so its block runs.
      </text>
      <text x="16" y="280" className={NOTE}>
        The dashed part is skipped: 95 &gt;= 60 is never asked.
      </text>
    </svg>
  )
}
