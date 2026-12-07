/** The heading of one part of a topic page: Learn, Practice, Prove it. */
export function SectionHeading({
  id,
  eyebrow,
  children,
}: {
  id: string
  /** A line above the heading: "Part 2 of 5 · about 30 min" (ADR-0025). */
  eyebrow?: string
  children: string
}) {
  const heading = (
    // Focusable, so "Prove it now" and the part buttons can move focus to it.
    <h2 id={id} tabIndex={-1} className="text-2xl font-bold">
      {children}
    </h2>
  )
  if (!eyebrow) return heading
  return (
    <div>
      <p className="text-xs font-semibold tracking-wide text-muted uppercase">
        {eyebrow}
      </p>
      {heading}
    </div>
  )
}
