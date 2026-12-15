import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import EventDiagram from './event-diagram.tsx'
import NtpExchange from './ntp-exchange.tsx'
import { exchange, TRUE_OFFSET } from './ntp.ts'

/**
 * The two figures in "Time", held to the lesson's own examples: the NTP
 * exchange T1 1000, T2 1530, T3 1532, T4 1062 (out 50 ms, back 10, the
 * server really 480 ms ahead), and the three-machine event diagram the
 * lesson stamps line by line.
 */
describe('the NTP sums', () => {
  it("give the lesson's worked example", () => {
    expect(exchange(50, 10)).toEqual({
      t1: 1000,
      t2: 1530,
      t3: 1532,
      t4: 1062,
      delay: 60,
      measured: 500,
      error: 20,
      bound: 30,
    })
  })

  it('are right when the two trips take as long', () => {
    for (const ms of [0, 7, 40, 100]) {
      const sums = exchange(ms, ms)
      expect(sums.measured).toBe(TRUE_OFFSET)
      expect(sums.error).toBe(0)
      expect(sums.delay).toBe(2 * ms)
    }
  })

  it('are wrong by at most half the round trip', () => {
    expect(exchange(100, 0).error).toBe(50)
    expect(exchange(100, 0).bound).toBe(50)
    expect(exchange(0, 100).error).toBe(-50)
    for (const [out, back] of [
      [50, 10],
      [3, 90],
      [64, 63],
    ]) {
      const sums = exchange(out, back)
      expect(sums.error).toBe((out - back) / 2)
      expect(Math.abs(sums.error)).toBeLessThanOrEqual(sums.bound)
    }
  })
})

describe('ntp-exchange', () => {
  it("opens on the lesson's example", () => {
    render(<NtpExchange />)
    expect(screen.getByText('T4 1062')).toBeTruthy()
    expect(screen.getByText('T2 1530')).toBeTruthy()
    expect(screen.getByText('500 ms')).toBeTruthy()
    expect(screen.getByText('60 ms')).toBeTruthy()
    expect(screen.getByText(/Wrong by 20 ms/)).toBeTruthy()
    expect(screen.getByText(/within the bound of 30 ms/)).toBeTruthy()
  })

  it('works the sums again when a trip changes', () => {
    render(<NtpExchange />)
    fireEvent.change(screen.getByLabelText(/Trip back/), {
      target: { value: '50' },
    })
    expect(screen.getByText('480 ms')).toBeTruthy()
    expect(screen.getByText(/Wrong by 0 ms/)).toBeTruthy()
  })
})

describe('event-diagram', () => {
  it("shows the lesson's stamps", () => {
    render(<EventDiagram />)
    for (const text of [
      'l1: 1',
      'l2: 2',
      'f1: 1',
      'f2: 3',
      'f3: 4',
      'd1: 1',
      'd2: 5',
      '1,0,0',
      '2,0,0',
      '0,1,0',
      '2,2,0',
      '2,3,0',
      '0,0,1',
      '2,3,2',
      'm1',
      'm2',
      'concurrent',
    ]) {
      expect(screen.getByText(text)).toBeTruthy()
    }
  })
})
