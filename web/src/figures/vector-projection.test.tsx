import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { dot, project, show, tidy } from './projection.ts'
import VectorProjection from './vector-projection.tsx'

describe('the sums', () => {
  it("matches the lesson's dot products", () => {
    expect(dot([5, 12], [12, 5])).toBe(120)
    expect(dot([5, 12], [5, 12])).toBe(169)
    expect(dot([5, 12], [12, -5])).toBe(0)
  })

  it("matches the lesson's projection: [2, 3] onto [4, 0]", () => {
    expect(project([2, 3], [4, 0])).toEqual({
      vDotW: 8,
      wDotW: 16,
      copies: 0.5,
      shadow: [2, 0],
      rest: [0, 3],
    })
  })

  it('leaves a rest that is perpendicular to w, whatever the vectors', () => {
    const vs = [
      [2, 3],
      [-4, 1],
      [3, -3],
      [0, 4],
    ] as const
    const ws = [
      [4, 0],
      [1, 1],
      [-2, 3],
      [3, -4],
    ] as const
    for (const v of vs) {
      for (const w of ws) {
        const { shadow, rest } = project(v, w)!
        expect(dot(rest, w)).toBeCloseTo(0, 10)
        // The shadow and the rest add back up to v.
        expect(shadow[0] + rest[0]).toBeCloseTo(v[0], 10)
        expect(shadow[1] + rest[1]).toBeCloseTo(v[1], 10)
      }
    }
  })

  it('projects onto a slanted and a backwards w', () => {
    // [3, 1] onto [1, 1]: 4 / 2 = 2 copies.
    expect(project([3, 1], [1, 1])!.shadow).toEqual([2, 2])
    // [2, 3] onto [-4, 0]: the same shadow, as minus half a copy.
    const backwards = project([2, 3], [-4, 0])!
    expect(backwards.copies).toBe(-0.5)
    expect(show(backwards.shadow)).toBe('[2, 0]')
  })

  it('has no shadow on the zero vector', () => {
    expect(project([2, 3], [0, 0])).toBeNull()
  })

  it('prints numbers tidily', () => {
    expect(tidy(0.5)).toBe('0.5')
    expect(tidy(2 / 3)).toBe('0.67')
    expect(tidy(-0)).toBe('0')
    expect(tidy(-0.001)).toBe('0')
    expect(show([1.5, -2])).toBe('[1.5, -2]')
  })
})

describe('VectorProjection', () => {
  it("opens on the lesson's example and says it in words", () => {
    const { container } = render(<VectorProjection />)
    const words = container.querySelector('[aria-live]')
    expect(words).toHaveTextContent(
      'v = [2, 3], w = [4, 0]. v @ w = 2 × 4 + 3 × 0 = 8, positive: they point broadly the same way.',
    )
    expect(words).toHaveTextContent(
      'The shadow is 8 / 16 = 0.5 copies of w: [2, 0]. What is left of v, [0, 3], is perpendicular to w.',
    )
  })

  it('follows the sliders', () => {
    const { container } = render(<VectorProjection />)
    fireEvent.change(screen.getByLabelText(/w up/), { target: { value: '4' } })
    fireEvent.change(screen.getByLabelText(/v along/), {
      target: { value: '-3' },
    })
    // v = [-3, 3], w = [4, 4]: at a right angle.
    const words = container.querySelector('[aria-live]')
    expect(words).toHaveTextContent(
      'v @ w = -3 × 4 + 3 × 4 = 0, zero: no part of v lies along w.',
    )
    expect(words).toHaveTextContent(
      'The shadow is 0 / 32 = 0 copies of w: [0, 0]. What is left of v, [-3, 3], is perpendicular to w.',
    )
  })

  it('says why there is no shadow when w is the zero vector', () => {
    const { container } = render(<VectorProjection />)
    fireEvent.change(screen.getByLabelText(/w along/), {
      target: { value: '0' },
    })
    expect(container.querySelector('[aria-live]')).toHaveTextContent(
      'w is the zero vector. It has no direction, so there is no line for a shadow to fall on.',
    )
  })

  it('has a labelled slider for each entry', () => {
    render(<VectorProjection />)
    expect(screen.getAllByRole('slider')).toHaveLength(4)
    expect(screen.getByLabelText(/v up/)).toHaveValue('3')
  })
})
