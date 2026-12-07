import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Figure } from './Figure.tsx'
import { FIGURE_NAMES } from './figureFiles.ts'

describe('Figure', () => {
  it('shows the drawing, says what it shows, and captions it', async () => {
    const { container } = render(
      <Figure
        name="while-loop"
        alt="A flowchart of a loop."
        caption="A while loop asks its test before every pass."
      />,
    )
    // The words a screen reader hears in place of the drawing.
    expect(screen.getByText('Figure: A flowchart of a loop.')).toHaveClass(
      'sr-only',
    )
    expect(
      screen.getByText('A while loop asks its test before every pass.'),
    ).toBeInTheDocument()
    // The drawing arrives a moment later, and is hidden from screen readers.
    // A generous wait: the drawing is a file of its own, and a busy test
    // machine can take more than the default second to load it.
    expect(
      await screen.findByText('i += 1', {}, { timeout: 10_000 }),
    ).toBeInTheDocument()
    expect(container.querySelector('svg')).toHaveAttribute(
      'aria-hidden',
      'true',
    )
  })

  it('shows `backticks` in a caption as code', () => {
    render(<Figure name="while-loop" alt="A." caption="A `while` loop." />)
    expect(screen.getByText('while').tagName).toBe('CODE')
  })

  it('says so, without breaking the page, when the name is unknown', () => {
    render(<Figure name="no-such-figure" alt="Nothing." caption="Nothing." />)
    expect(screen.getByText('This figure is missing.')).toBeInTheDocument()
  })

  it('carries the place the outline points at', () => {
    const { container } = render(
      <Figure
        name="while-loop"
        alt="A."
        caption="B."
        id="place-lesson-3"
        data-place="place-lesson-3"
      />,
    )
    const figure = container.querySelector('figure')
    expect(figure).toHaveAttribute('id', 'place-lesson-3')
    expect(figure).toHaveAttribute('data-place', 'place-lesson-3')
  })

  it('lists every figure by its file name, tests left out', () => {
    expect(FIGURE_NAMES).toEqual(
      expect.arrayContaining(['compound-growth', 'name-tags', 'while-loop']),
    )
    expect(FIGURE_NAMES.some((name) => name.includes('.test'))).toBe(false)
  })

  it.each(FIGURE_NAMES)('draws "%s"', async (name) => {
    const { container } = render(<Figure name={name} alt="A." caption="B." />)
    await screen.findByText('B.')
    // Every figure is a drawing: an <svg> appears once it has downloaded.
    await expect
      .poll(() => container.querySelector('svg'), { timeout: 5000 })
      .not.toBeNull()
  })
})
