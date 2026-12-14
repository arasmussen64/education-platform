/**
 * Three zones of three servers each, carrying a peak of 400 requests a
 * second, every server measured at 100 a second and allowed 70% of it.
 * Shown in "Capacity", under "A zone": with every zone up each server is
 * 44% busy; with zone a lost, its share moves to b and c, whose six servers
 * rise to 67%, still under the 70% line. Bars and words are HTML, not SVG
 * text, so they stay readable on a phone; the limit is a dashed line,
 * drawn again as a small key beside the note that names it, and every
 * number is written beside its bar.
 */

const PEAK = 400
const CAPACITY = 100
const LIMIT = 70
const ZONES = ['a', 'b', 'c']
const PER_ZONE = 3

function Fleet({ lost }: { lost: string | null }) {
  const serving = (ZONES.length - (lost ? 1 : 0)) * PER_ZONE
  const each = PEAK / serving
  const busy = Math.round((100 * each) / CAPACITY)
  return (
    <ul className="space-y-1.5 text-sm">
      {ZONES.map((zone) => (
        <li key={zone} className="flex items-center gap-2">
          <span className="w-14 shrink-0">zone {zone}</span>
          {zone === lost ? (
            <span className="flex-1 text-muted line-through">
              lost: {PER_ZONE} servers, none serving
            </span>
          ) : (
            <span className="flex flex-1 flex-col gap-0.5">
              {Array.from({ length: PER_ZONE }, (_, i) => (
                <span key={i} className="relative block h-3">
                  <span
                    className="absolute inset-y-0 left-0 bg-series-1"
                    style={{ width: `${busy}%` }}
                  />
                  <span
                    className="absolute inset-y-[-2px] border-l-2 border-dashed border-ink"
                    style={{ left: `${LIMIT}%` }}
                  />
                </span>
              ))}
            </span>
          )}
          <span className="w-28 shrink-0 text-right tabular-nums">
            {zone === lost ? '' : `${Math.round(each)}/s, ${busy}% busy`}
          </span>
        </li>
      ))}
    </ul>
  )
}

export default function ZoneHeadroom() {
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <p className="text-sm font-semibold">Every zone up</p>
        <Fleet lost={null} />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-semibold">Zone a lost</p>
        <Fleet lost="a" />
      </div>
      <p className="text-sm text-muted">
        <svg
          viewBox="0 0 24 12"
          aria-hidden="true"
          className="mr-1 inline-block h-3 w-6 align-middle"
        >
          <path
            d="M2 6 H22"
            className="stroke-ink"
            strokeWidth="2"
            strokeDasharray="3 2"
          />
        </svg>
        Peak {PEAK}/s. Each server measured at {CAPACITY}/s and allowed {LIMIT}%
        of it (the dashed line), {(CAPACITY * LIMIT) / 100}/s. Nine servers,
        three a zone.
      </p>
    </div>
  )
}
