/**
 * The ten characters of a file's mode, `-rwxr-x---`, taken apart: one for
 * the type, then three each for the owner, the group and others, and each
 * three added up to a digit, 750. Shown in "Users, groups and permissions",
 * on the lesson's own `deploy.sh`.
 *
 * The string is read as one word until someone draws the cuts in it. Each
 * character has a cell of its own, with a bracket under each group of three
 * and the sum under the bracket, so the eye goes from letters to a digit.
 */

const CELL = 'fill-card stroke-ink'
const BRACKET = 'fill-none stroke-ink'
const LETTER = 'fill-ink font-mono text-[20px]'
const NAME = 'fill-ink text-[12.5px] font-semibold'
const NOTE = 'fill-muted text-[12px]'
const SUM = 'fill-ink font-mono text-[12px]'
const DIGIT = 'fill-ink font-mono text-[22px] font-bold'

const MODE = '-rwxr-x---'
const WIDTH = 30
const START = 20

const WHO = [
  { name: 'owner', may: 'read, write, run', sum: '4 + 2 + 1', digit: '7' },
  { name: 'group', may: 'read, run', sum: '4 + 0 + 1', digit: '5' },
  { name: 'others', may: 'nothing', sum: '0 + 0 + 0', digit: '0' },
]

export default function PermissionBits() {
  return (
    <svg
      viewBox="0 0 340 222"
      aria-hidden="true"
      className="mx-auto h-auto w-full max-w-[420px]"
      strokeWidth="1.5"
    >
      {/* What each letter is worth. */}
      <text x="170" y="14" textAnchor="middle" className={SUM}>
        r = 4, w = 2, x = 1, - = 0
      </text>

      {[...MODE].map((letter, index) => (
        <g key={index}>
          <rect
            x={START + index * WIDTH}
            y="26"
            width={WIDTH}
            height="38"
            className={CELL}
          />
          <text
            x={START + index * WIDTH + WIDTH / 2}
            y="52"
            textAnchor="middle"
            className={LETTER}
          >
            {letter}
          </text>
        </g>
      ))}

      {/* The first character stands alone: what kind of thing this is. */}
      <path d="M24 72 v6 h22 v-6" className={BRACKET} />
      <text x="35" y="96" textAnchor="middle" className={NAME}>
        type
      </text>
      <text x="35" y="114" textAnchor="middle" className={NOTE}>
        a file
      </text>

      {WHO.map((who, index) => {
        const left = START + WIDTH + index * 3 * WIDTH
        const middle = left + (3 * WIDTH) / 2
        return (
          <g key={who.name}>
            <path
              d={`M${left + 4} 72 v6 h${3 * WIDTH - 8} v-6`}
              className={BRACKET}
            />
            <text x={middle} y="96" textAnchor="middle" className={NAME}>
              {who.name}
            </text>
            <text x={middle} y="114" textAnchor="middle" className={NOTE}>
              {who.may}
            </text>
            <text x={middle} y="140" textAnchor="middle" className={SUM}>
              {who.sum}
            </text>
            <text x={middle} y="170" textAnchor="middle" className={DIGIT}>
              {who.digit}
            </text>
          </g>
        )
      })}

      <text x="170" y="206" textAnchor="middle" className={NAME}>
        Read the three digits together: 750
      </text>
    </svg>
  )
}
