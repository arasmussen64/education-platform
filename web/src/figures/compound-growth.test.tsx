import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import CompoundGrowth from './compound-growth.tsx'
import { compound, dollars, niceCeiling, simple } from './growth.ts'

describe('the sums', () => {
  it("matches the lesson's numbers: $1,000 at 7% for 30 years", () => {
    expect(dollars(compound(1000, 0.07, 30))).toBe('$7,612')
    expect(dollars(simple(1000, 0.07, 30))).toBe('$3,100')
  })

  it('starts both at the amount put in', () => {
    expect(compound(1000, 0.07, 0)).toBe(1000)
    expect(simple(1000, 0.07, 0)).toBe(1000)
  })

  it('tops the scale with a round number at or above the largest amount', () => {
    expect(niceCeiling(7612)).toBe(10000)
    expect(niceCeiling(1050)).toBe(2000)
    expect(niceCeiling(2400)).toBe(2500)
    expect(niceCeiling(5000)).toBe(5000)
    expect(niceCeiling(93051)).toBe(100000)
  })
})

describe('CompoundGrowth', () => {
  it("opens on the lesson's example and says it in words", () => {
    render(<CompoundGrowth />)
    expect(screen.getByText(/After 30 years:/).parentElement).toHaveTextContent(
      'After 30 years: compound $7,612, simple $3,100. The gap, $4,512, is interest earned on interest.',
    )
  })

  it('follows the rate and the time', () => {
    render(<CompoundGrowth />)
    fireEvent.change(screen.getByLabelText(/Rate/), { target: { value: '10' } })
    fireEvent.change(screen.getByLabelText(/Time/), { target: { value: '20' } })
    expect(screen.getByText(/After 20 years:/).parentElement).toHaveTextContent(
      'compound $6,727, simple $3,000',
    )
  })

  it('gives the same numbers as a table, every five years', () => {
    render(<CompoundGrowth />)
    const rows = screen.getAllByRole('row', { hidden: true })
    // A heading row, then years 0, 5, … 30.
    expect(rows).toHaveLength(8)
    expect(rows[1]).toHaveTextContent('0$1,000$1,000')
    expect(rows[7]).toHaveTextContent('30$3,100$7,612')
  })
})
