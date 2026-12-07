/**
 * How a `while` loop runs, as a flowchart: the test is asked before every
 * pass, True goes round again, False leaves. Shown in "while loops".
 *
 * Drawn with the page's own colours (text-ink, text-muted), so it follows
 * the light and dark themes.
 */

const BOX = 'fill-card stroke-ink'
const ARROW = 'fill-none stroke-ink'
const CODE = 'fill-ink font-mono text-[15px]'
const NOTE = 'fill-muted text-[13px]'

export default function WhileLoop() {
  return (
    <svg
      viewBox="0 0 480 304"
      aria-hidden="true"
      className="mx-auto h-auto w-full max-w-[480px]"
      strokeWidth="1.5"
    >
      <defs>
        <marker
          id="while-loop-arrow"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M0 0 L10 5 L0 10 z" className="fill-ink" stroke="none" />
        </marker>
      </defs>

      {/* The line before the loop. */}
      <rect x="170" y="10" width="140" height="36" rx="6" className={BOX} />
      <text x="240" y="33" textAnchor="middle" className={CODE}>
        i = 0
      </text>
      <path
        d="M240 46 V72"
        className={ARROW}
        markerEnd="url(#while-loop-arrow)"
      />

      {/* The test, asked before every pass. */}
      <path d="M240 74 L330 110 L240 146 L150 110 z" className={BOX} />
      <text x="240" y="115" textAnchor="middle" className={CODE}>
        i &lt; 3 ?
      </text>

      {/* True: run the block. */}
      <path
        d="M240 146 V182"
        className={ARROW}
        markerEnd="url(#while-loop-arrow)"
      />
      <text x="250" y="168" className={NOTE}>
        True
      </text>
      <rect x="150" y="184" width="180" height="60" rx="6" className={BOX} />
      <text x="240" y="209" textAnchor="middle" className={CODE}>
        print(i)
      </text>
      <text x="240" y="231" textAnchor="middle" className={CODE}>
        i += 1
      </text>

      {/* Back up to the test. */}
      <path
        d="M150 214 H92 V110 H148"
        className={ARROW}
        markerEnd="url(#while-loop-arrow)"
      />
      <text x="84" y="158" textAnchor="end" className={NOTE}>
        back to
      </text>
      <text x="84" y="175" textAnchor="end" className={NOTE}>
        the test
      </text>

      {/* False: leave the loop. */}
      <path
        d="M330 110 H400 V254"
        className={ARROW}
        markerEnd="url(#while-loop-arrow)"
      />
      <text x="344" y="102" className={NOTE}>
        False
      </text>
      <rect x="330" y="256" width="140" height="38" rx="6" className={BOX} />
      <text
        x="400"
        y="280"
        textAnchor="middle"
        className="fill-ink text-[14px]"
      >
        lines after the loop
      </text>
    </svg>
  )
}
