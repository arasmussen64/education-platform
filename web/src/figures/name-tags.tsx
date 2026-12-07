/**
 * Names as tags that point at values: `b = a` points `b` at the value `a`
 * has now, and a later `a = 8` moves only `a`'s tag. Shown in "Variables".
 */

const TAG = 'fill-sunken stroke-ink'
const VALUE = 'fill-card stroke-ink'
const ARROW = 'fill-none stroke-ink'
const CODE = 'fill-ink font-mono text-[15px]'
const NOTE = 'fill-muted text-[13px]'

/** One name tag, its point on the right. */
function Tag({ x, y, name }: { x: number; y: number; name: string }) {
  return (
    <>
      <path
        d={`M${x} ${y} h44 l14 15 l-14 15 h-44 z`}
        className={TAG}
        strokeLinejoin="round"
      />
      <text x={x + 22} y={y + 20} textAnchor="middle" className={CODE}>
        {name}
      </text>
    </>
  )
}

/** One value, in a circle. */
function Value({ x, y, value }: { x: number; y: number; value: string }) {
  return (
    <>
      <circle cx={x} cy={y} r="20" className={VALUE} />
      <text x={x} y={y + 5} textAnchor="middle" className={CODE}>
        {value}
      </text>
    </>
  )
}

export default function NameTags() {
  return (
    <svg
      viewBox="0 0 480 196"
      aria-hidden="true"
      className="mx-auto h-auto w-full max-w-[480px]"
      strokeWidth="1.5"
    >
      <defs>
        <marker
          id="name-tags-arrow"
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

      {/* Left: both names point at the one 5. */}
      <text x="20" y="22" className={CODE}>
        a = 5
      </text>
      <text x="20" y="42" className={CODE}>
        b = a
      </text>
      <Tag x={20} y={70} name="a" />
      <Tag x={20} y={130} name="b" />
      <Value x={170} y={115} value="5" />
      <path
        d="M80 85 L148 108"
        className={ARROW}
        markerEnd="url(#name-tags-arrow)"
      />
      <path
        d="M80 145 L148 122"
        className={ARROW}
        markerEnd="url(#name-tags-arrow)"
      />
      <text x="20" y="188" className={NOTE}>
        One value, two names.
      </text>

      <path d="M240 10 V186" className="stroke-line" strokeDasharray="4 4" />

      {/* Right: `a` has moved; `b` stays where it was. */}
      <text x="270" y="22" className={NOTE}>
        then
      </text>
      <text x="270" y="42" className={CODE}>
        a = 8
      </text>
      <Tag x={270} y={70} name="a" />
      <Tag x={270} y={130} name="b" />
      <Value x={430} y={85} value="8" />
      <Value x={430} y={145} value="5" />
      <path
        d="M330 85 H408"
        className={ARROW}
        markerEnd="url(#name-tags-arrow)"
      />
      <path
        d="M330 145 H408"
        className={ARROW}
        markerEnd="url(#name-tags-arrow)"
      />
      <text x="270" y="188" className={NOTE}>
        Only a's tag moved.
      </text>
    </svg>
  )
}
