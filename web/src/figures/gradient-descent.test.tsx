import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { behaviour, f, grad, height, path, yFactor } from './descent.ts'
import GradientDescent from './gradient-descent.tsx'

/** Rounded as the lesson's code rounds: `np.round(p, 3)`. */
const round3 = (value: number) => Math.round(value * 1000) / 1000

describe('the sums', () => {
  it("starts where the lesson's run starts", () => {
    expect(f([0, 0])).toBe(11)
    expect(grad([0, 0])).toEqual([-6, 4])
    expect(f([3, -1])).toBe(0)
  })

  it("matches the lesson's printed steps at rate 0.1", () => {
    const points = path(0.1, 50)
    expect(points[1].map(round3)).toEqual([0.6, -0.4])
    expect(height(f(points[1]))).toBe('6.48')
    expect(points[2].map(round3)).toEqual([1.08, -0.64])
    expect(height(f(points[2]))).toBe('3.9456')
    expect(points[10].map(round3)).toEqual([2.678, -0.994])
    expect(height(f(points[10]))).toBe('0.1038')
    expect(points[50].map(round3)).toEqual([3, -1])
    expect(height(f(points[50]))).toBe('0')
  })

  it("matches the lesson's four rates after 20 steps", () => {
    const after20 = (rate: number) => f(path(rate, 20)[20])
    expect(height(after20(0.01))).toBe('4.402')
    expect(height(after20(0.1))).toBe('0.0012')
    expect(height(after20(0.4))).toBe('0')
    // The lesson prints 1400075.3932.
    expect(after20(0.6)).toBeCloseTo(1400075.3932, 3)
    expect(height(after20(0.6))).toBe('1,400,075')
  })

  it('names what each rate does', () => {
    expect(behaviour(0.01)).toBe('crawls')
    expect(behaviour(0.05)).toBe('crawls')
    expect(behaviour(0.06)).toBe('arrives')
    expect(behaviour(0.1)).toBe('arrives')
    expect(behaviour(0.4)).toBe('arrives')
    expect(behaviour(0.5)).toBe('bounces')
    expect(behaviour(0.51)).toBe('diverges')
    expect(behaviour(0.6)).toBe('diverges')
  })

  it('agrees with the runs themselves, for every rate on the slider', () => {
    for (let hundredths = 1; hundredths <= 60; hundredths++) {
      const rate = hundredths / 100
      const end = f(path(rate, 200)[200])
      const kind = behaviour(rate)
      if (kind === 'diverges') expect(end).toBeGreaterThan(11)
      if (kind === 'arrives') expect(end).toBeLessThan(0.001)
      // Bouncing: y swaps between 0 and -2 for ever, so the height stays at 2.
      if (kind === 'bounces') expect(end).toBeCloseTo(2, 6)
    }
  })

  it('says what one step does to y', () => {
    // "a step at rate 0.6 moves y … 1.4 times as far up the other side"
    expect(yFactor(0.6)).toBeCloseTo(-1.4, 10)
    expect(yFactor(0.1)).toBeCloseTo(0.6, 10)
  })
})

describe('GradientDescent', () => {
  const words = (container: HTMLElement) =>
    container.querySelector('[aria-live]')

  it("opens at the lesson's start and rate, before any step", () => {
    const { container } = render(<GradientDescent />)
    expect(words(container)).toHaveTextContent(
      'Rate 0.1, after 0 steps: the point is at (0, 0) and the height is 11.',
    )
    expect(words(container)).toHaveTextContent(
      'Each step leaves y at 0.6 of its distance from the bottom. It arrives.',
    )
  })

  it('takes a step at a time, and Reset goes back to the start', () => {
    const { container } = render(<GradientDescent />)
    fireEvent.click(screen.getByRole('button', { name: 'Step' }))
    expect(words(container)).toHaveTextContent(
      'after 1 step: the point is at (0.6, -0.4) and the height is 6.48.',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Step' }))
    expect(words(container)).toHaveTextContent(
      'after 2 steps: the point is at (1.08, -0.64) and the height is 3.9456.',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(words(container)).toHaveTextContent('after 0 steps')
    expect(screen.getByRole('button', { name: 'Reset' })).toBeDisabled()
  })

  it('shows the three behaviours: crawling, arriving, blowing up', () => {
    const { container } = render(<GradientDescent />)
    const rate = screen.getByLabelText(/Learning rate/)
    const twenty = screen.getByRole('button', { name: '20 steps' })

    fireEvent.change(rate, { target: { value: '1' } })
    fireEvent.click(twenty)
    expect(words(container)).toHaveTextContent(
      'Rate 0.01, after 20 steps: the point is at (0.997, -0.558) and the height is 4.402.',
    )
    expect(words(container)).toHaveTextContent('It crawls.')

    fireEvent.change(rate, { target: { value: '40' } })
    // A new rate starts a new run.
    expect(words(container)).toHaveTextContent('Rate 0.4, after 0 steps')
    fireEvent.click(twenty)
    expect(words(container)).toHaveTextContent('the height is 0.')
    expect(words(container)).toHaveTextContent('It arrives.')

    fireEvent.change(rate, { target: { value: '60' } })
    fireEvent.click(twenty)
    expect(words(container)).toHaveTextContent(
      'the height is 1,400,075. It has left the picture.',
    )
    expect(words(container)).toHaveTextContent(
      'Each step carries y across the valley floor and 1.4 times as far up the other side. Every step lands further out. It diverges.',
    )
  })

  it('gives the same run as a table', () => {
    render(<GradientDescent />)
    fireEvent.click(screen.getByRole('button', { name: 'Step' }))
    const rows = screen.getAllByRole('row', { hidden: true })
    // A heading row, the start, and one step.
    expect(rows).toHaveLength(3)
    expect(rows[1]).toHaveTextContent('00011')
    expect(rows[2]).toHaveTextContent('10.6-0.46.48')
  })
})
