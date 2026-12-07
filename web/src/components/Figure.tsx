import { Suspense } from 'react'
import { DRAWINGS } from './figureFiles.ts'

/**
 * A caption is one line of plain text, where `backticks` mark code as they
 * do in the lesson around it: every second piece is code.
 */
function withCode(text: string) {
  return text
    .split('`')
    .map((piece, index) =>
      index % 2 === 1 ? <code key={index}>{piece}</code> : piece,
    )
}

type Props = {
  /** Which figure: a file name in src/figures, without ".tsx". */
  name: string
  /** What the figure shows, for someone who can't see it. */
  alt: string
  /** The line under the figure, shown to everyone. */
  caption: string
  /** A place on the page the outline can point at (LessonView sets it). */
  id?: string
  'data-place'?: string
}

/**
 * A picture in a lesson (ADR-0032): a drawing, or a chart the learner can
 * change. Words and a picture together are remembered better than words
 * alone ("dual coding", docs/learning-science.md).
 *
 * The drawing itself is hidden from screen readers, which hear `alt`
 * instead; a figure's sliders and buttons are still reached, since they sit
 * outside the part that's hidden.
 */
export function Figure({ name, alt, caption, id, ...rest }: Props) {
  const Drawing = DRAWINGS[name]
  return (
    <figure
      id={id}
      data-place={rest['data-place']}
      className="space-y-3 rounded-lg border border-line bg-card p-4"
    >
      <p className="sr-only">Figure: {alt}</p>
      {Drawing ? (
        // The space is held while the drawing downloads, so the page
        // doesn't jump when it arrives.
        <Suspense fallback={<div className="min-h-48" aria-hidden="true" />}>
          <Drawing />
        </Suspense>
      ) : (
        // The validator refuses an unknown name, so a learner never sees
        // this; it's here so a slip shows as a line and not a broken page.
        <p className="text-sm text-muted">This figure is missing.</p>
      )}
      <figcaption className="text-sm text-muted">
        {withCode(caption)}
      </figcaption>
    </figure>
  )
}
