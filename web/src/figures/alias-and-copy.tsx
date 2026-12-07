/**
 * An alias against a copy: after `b = a` two names point at one list, so an
 * append through `b` shows through `a`; after `b = list(a)` there are two
 * lists, and `a` keeps its three items. Shown in "References and mutation".
 *
 * Drawn as two panels with the same two lines of code but for the one
 * that differs, so the only thing to compare is where the arrows end.
 */

const TAG = 'fill-sunken stroke-ink'
const LIST = 'fill-card stroke-ink'
const ARROW = 'fill-none stroke-ink'
const CODE = 'fill-ink font-mono text-[13px]'
const NOTE = 'fill-muted text-[12px]'

/** One name tag, its point on the right (as in "Variables"). */
function Tag({ y, name }: { y: number; name: string }) {
  return (
    <>
      <path
        d={`M130 ${y} h44 l14 15 l-14 15 h-44 z`}
        className={TAG}
        strokeLinejoin="round"
      />
      <text x="152" y={y + 20} textAnchor="middle" className={CODE}>
        {name}
      </text>
    </>
  )
}

/** One list, written the way Python prints it. */
function List({ y, items }: { y: number; items: string }) {
  return (
    <>
      <rect x="236" y={y} width="112" height="30" rx="6" className={LIST} />
      <text x="292" y={y + 20} textAnchor="middle" className={CODE}>
        {items}
      </text>
    </>
  )
}

export default function AliasAndCopy() {
  return (
    <svg
      viewBox="0 0 360 236"
      aria-hidden="true"
      className="mx-auto h-auto w-full max-w-[440px]"
      strokeWidth="1.5"
    >
      <defs>
        <marker
          id="alias-and-copy-arrow"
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

      {/* Top: an alias. Both arrows end at the one list. */}
      <text x="12" y="44" className={CODE}>
        b = a
      </text>
      <text x="12" y="64" className={CODE}>
        b.append(4)
      </text>
      <Tag y={18} name="a" />
      <Tag y={62} name="b" />
      <List y={40} items="[1, 2, 3, 4]" />
      <path
        d="M188 33 L234 49"
        className={ARROW}
        markerEnd="url(#alias-and-copy-arrow)"
      />
      <path
        d="M188 77 L234 61"
        className={ARROW}
        markerEnd="url(#alias-and-copy-arrow)"
      />
      <text x="12" y="110" className={NOTE}>
        One list with two names: a shows the 4 too.
      </text>

      <path d="M12 122 H348" className="stroke-line" strokeDasharray="4 4" />

      {/* Bottom: a copy. Each name has a list of its own. */}
      <text x="12" y="162" className={CODE}>
        b = list(a)
      </text>
      <text x="12" y="182" className={CODE}>
        b.append(4)
      </text>
      <Tag y={136} name="a" />
      <Tag y={180} name="b" />
      <List y={136} items="[1, 2, 3]" />
      <List y={180} items="[1, 2, 3, 4]" />
      <path
        d="M188 151 H234"
        className={ARROW}
        markerEnd="url(#alias-and-copy-arrow)"
      />
      <path
        d="M188 195 H234"
        className={ARROW}
        markerEnd="url(#alias-and-copy-arrow)"
      />
      <text x="12" y="228" className={NOTE}>
        Two lists, one name each: a is unchanged.
      </text>
    </svg>
  )
}
