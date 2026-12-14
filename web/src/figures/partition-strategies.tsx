/**
 * The same twelve orders cut three ways into three partitions. Shown in
 * "Partitioning", after list and directory partitioning: by range of month
 * (order kept, and December's partition takes every new order), by hash of
 * the order id (four each, months mixed), and by a list of countries (one
 * partition holds eight of the twelve).
 *
 * Plain HTML boxes, so each order's label keeps the page's text size on a
 * phone; only the small bar in each box, its share of the twelve, is drawn.
 * Each box says in words what it holds, so the figure reads without colour.
 */

type Month = 'Oct' | 'Nov' | 'Dec'
type Country = 'GB' | 'IE' | 'FR'
type Order = { id: number; month: Month; country: Country; hash: number }

/** The twelve orders: 4 a month; 8 from GB, 2 each from IE and FR. */
const ORDERS: Order[] = [
  { id: 1, month: 'Oct', country: 'GB', hash: 0 },
  { id: 2, month: 'Oct', country: 'GB', hash: 2 },
  { id: 3, month: 'Oct', country: 'IE', hash: 1 },
  { id: 4, month: 'Oct', country: 'GB', hash: 2 },
  { id: 5, month: 'Nov', country: 'GB', hash: 1 },
  { id: 6, month: 'Nov', country: 'FR', hash: 0 },
  { id: 7, month: 'Nov', country: 'GB', hash: 2 },
  { id: 8, month: 'Nov', country: 'GB', hash: 0 },
  { id: 9, month: 'Dec', country: 'GB', hash: 1 },
  { id: 10, month: 'Dec', country: 'IE', hash: 2 },
  { id: 11, month: 'Dec', country: 'FR', hash: 0 },
  { id: 12, month: 'Dec', country: 'GB', hash: 1 },
]

type Box = { title: string; note?: string; orders: Order[] }
type Row = { heading: string; boxes: Box[] }

const ROWS: Row[] = [
  {
    heading: 'Range, by month: order kept',
    boxes: (['Oct', 'Nov', 'Dec'] as const).map((m) => ({
      title: m,
      note: m === 'Dec' ? 'every new order' : undefined,
      orders: ORDERS.filter((o) => o.month === m),
    })),
  },
  {
    heading: 'Hash of the order id: even, months mixed',
    boxes: [0, 1, 2].map((h) => ({
      title: `hash ${h}`,
      orders: ORDERS.filter((o) => o.hash === h),
    })),
  },
  {
    heading: 'List, by country: one box takes most',
    boxes: (['GB', 'IE', 'FR'] as const).map((c) => {
      const orders = ORDERS.filter((o) => o.country === c)
      return {
        title: c,
        note: orders.length > 4 ? `${orders.length} of 12` : undefined,
        orders,
      }
    }),
  },
]

export default function PartitionStrategies() {
  return (
    <div className="space-y-4">
      {ROWS.map((row) => (
        <section key={row.heading} className="space-y-1.5">
          <h4 className="text-sm font-semibold">{row.heading}</h4>
          <div className="grid grid-cols-3 gap-2">
            {row.boxes.map((box) => (
              <div
                key={box.title}
                className="rounded border border-line-strong p-1.5 text-sm"
              >
                <div className="font-semibold">{box.title}</div>
                {box.note && (
                  <div className="text-xs font-semibold text-muted">
                    {box.note}
                  </div>
                )}
                {/* How full the partition is: its share of the twelve. */}
                <svg
                  viewBox="0 0 120 8"
                  aria-hidden="true"
                  className="mt-1 h-2 w-full"
                  preserveAspectRatio="none"
                >
                  <rect width={120} height={8} className="fill-line" />
                  <rect
                    width={(120 * box.orders.length) / ORDERS.length}
                    height={8}
                    className="fill-series-1"
                  />
                </svg>
                <ul className="mt-1 space-y-0.5 text-xs tabular-nums">
                  {box.orders.map((o) => (
                    <li key={o.id}>
                      #{o.id} {o.month} {o.country}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
