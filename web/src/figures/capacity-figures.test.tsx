import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import AutoscaleLag from './autoscale-lag.tsx'
import {
  busiestBeforeHelp,
  capacityAt,
  highestSafeTarget,
  loadAt,
  percent,
} from './autoscale.ts'
import ZoneHeadroom from './zone-headroom.tsx'

/**
 * The two figures of "Capacity", held to the lesson's numbers: a 90%
 * target, a climb of 5% of it a minute and help 7 minutes away give
 * 121.5% before help arrives, and 74.07% is the highest safe target; nine
 * servers carrying 400 a second are 44% busy each, and 67% with a zone lost.
 */

describe('the autoscale sums', () => {
  it("match the lesson's example", () => {
    expect(busiestBeforeHelp(90, 5, 7)).toBeCloseTo(121.5, 10)
    expect(highestSafeTarget(5, 7)).toBeCloseTo(74.074, 3)
    expect(percent(121.5)).toBe('121.5%')
    expect(percent(highestSafeTarget(5, 7))).toBe('74.1%')
  })

  it("match est-ninety-too-late's and est-highest-target's numbers", () => {
    expect(busiestBeforeHelp(90, 3, 8)).toBeCloseTo(111.6, 10)
    expect(highestSafeTarget(3, 8)).toBeCloseTo(80.645, 3)
  })

  it('climb from the target and step capacity up once help arrives', () => {
    expect(loadAt(4, 90, 5)).toBe(90)
    expect(loadAt(11, 90, 5)).toBeCloseTo(121.5, 10)
    expect(capacityAt(10.75, 7)).toBe(100)
    expect(capacityAt(11, 7)).toBe(150)
  })

  it('keep the busiest at 100% for the highest safe target', () => {
    for (const [c, d] of [
      [1, 2],
      [5, 7],
      [10, 12],
    ]) {
      expect(busiestBeforeHelp(highestSafeTarget(c, d), c, d)).toBeCloseTo(
        100,
        10,
      )
    }
  })
})

describe('AutoscaleLag', () => {
  it("opens on the lesson's example and says it in words", () => {
    render(<AutoscaleLag />)
    expect(screen.getByText(/help 7/).parentElement).toHaveTextContent(
      'Target 90%, climbing 5% of it a minute, help 7 minutes away: busiest before help arrives: 121.5%, over what the fleet can do. The new servers serve at minute 11. The highest safe target at this climb and delay is 74.1%.',
    )
  })

  it('follows the sliders', () => {
    render(<AutoscaleLag />)
    fireEvent.change(screen.getByLabelText(/Target/), {
      target: { value: '70' },
    })
    expect(screen.getByText(/help 7/).parentElement).toHaveTextContent(
      'busiest before help arrives: 94.5%, within it',
    )
  })
})

describe('ZoneHeadroom', () => {
  it('shows nine servers 44% busy, then six at 67% with zone a lost', () => {
    render(<ZoneHeadroom />)
    expect(screen.getAllByText('44/s, 44% busy')).toHaveLength(3)
    expect(screen.getAllByText('67/s, 67% busy')).toHaveLength(2)
    expect(screen.getByText(/lost: 3 servers/)).toBeInTheDocument()
  })
})
