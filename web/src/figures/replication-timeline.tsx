/**
 * One order's life on the shop's pair, the leader db1 and its copy db2
 * 150 ms away, under each kind of replication. Shown in "Replication",
 * after the lab's failover: asynchronous confirms at 2 ms and the order is
 * lost if db1 dies in the next 150 ms; synchronous confirms only at 302 ms,
 * once db2's "done" has come back, so nothing confirmed is ever on one
 * machine alone.
 *
 * Plain HTML rows, so each step keeps the page's text size on a phone; only
 * the bar under each timeline is drawn. The risky stretch is named in words
 * beside it, so the figure reads without colour.
 */

type Step = { ms: number; text: string; strong?: boolean }
type Line = {
  heading: string
  steps: Step[]
  // The stretch in which a confirmed order sits on db1 alone, if any.
  risk?: [number, number]
  verdict: string
}

const END = 310

const LINES: Line[] = [
  {
    heading: 'Asynchronous: confirm, then send',
    steps: [
      { ms: 0, text: 'on db1’s disk' },
      { ms: 2, text: 'customer told “confirmed”', strong: true },
      { ms: 150, text: 'on db2’s disk' },
    ],
    risk: [2, 150],
    verdict: '2 to 150 ms: confirmed, on db1 alone. Lost if db1 dies now.',
  },
  {
    heading: 'Synchronous: send, wait, then confirm',
    steps: [
      { ms: 0, text: 'on db1’s disk' },
      { ms: 150, text: 'on db2’s disk' },
      { ms: 300, text: 'db2’s “done” back at db1' },
      { ms: 302, text: 'customer told “confirmed”', strong: true },
    ],
    verdict:
      'Never confirmed while on one machine. Each order waits 300 ms more.',
  },
]

export default function ReplicationTimeline() {
  return (
    <div className="space-y-4">
      {LINES.map((line) => (
        <section key={line.heading} className="space-y-1.5">
          <h4 className="text-sm font-semibold">{line.heading}</h4>
          {/* The timeline: 0 to 310 ms, the confirmation marked, and the
              stretch at risk shaded. */}
          <svg
            viewBox="0 0 310 12"
            aria-hidden="true"
            className="h-3 w-full"
            preserveAspectRatio="none"
          >
            <rect width={END} height={12} className="fill-line" />
            {line.risk && (
              <rect
                x={line.risk[0]}
                width={line.risk[1] - line.risk[0]}
                height={12}
                className="fill-series-2"
              />
            )}
            {line.steps.map((step) => (
              <rect
                key={step.ms}
                x={Math.min(step.ms, END - 2)}
                width={2}
                height={12}
                className={step.strong ? 'fill-series-1' : 'fill-ink'}
              />
            ))}
          </svg>
          <ol className="space-y-0.5 text-sm">
            {line.steps.map((step) => (
              <li key={step.ms} className="flex gap-2">
                <span className="w-16 shrink-0 tabular-nums text-muted">
                  {step.ms} ms
                </span>
                <span className={step.strong ? 'font-semibold' : undefined}>
                  {step.text}
                </span>
              </li>
            ))}
          </ol>
          <p className="text-sm font-semibold">{line.verdict}</p>
        </section>
      ))}
    </div>
  )
}
