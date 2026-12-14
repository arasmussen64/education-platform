import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import ChattyCalls from './chatty-calls.tsx'
import { seconds, waitSeconds } from './chatty.ts'
import EightOnThePath from './eight-on-the-path.tsx'

/**
 * The two figures of "The fallacies of distributed computing", held to the
 * lesson's numbers: the warehouse sync's 300 calls at 80 ms and two
 * crossings, 48 seconds, and the eight measurements of its lab.
 */

describe('the chatty sums', () => {
  it("match the lesson's warehouse: 300 calls, 80 ms, 2 crossings", () => {
    expect(waitSeconds(300, 80, 2)).toBe(48)
    expect(seconds(waitSeconds(300, 80, 2))).toBe('48.0 s')
    expect(seconds(waitSeconds(1, 80, 2))).toBe('0.16 s')
  })

  it("match the estimate's variants", () => {
    expect(waitSeconds(500, 30, 2)).toBe(30)
    expect(waitSeconds(120, 150, 2)).toBe(36)
  })
})

describe('ChattyCalls', () => {
  it("opens on the lesson's example and says it in words", () => {
    render(<ChattyCalls />)
    expect(
      screen.getByText(/one after another:/).parentElement,
    ).toHaveTextContent(
      '300 calls one after another: 300 × 2 × 80 ms = 48.0 s, past the 30-second deadline. One call for all of them waits 0.16 s.',
    )
  })

  it('follows the sliders back inside the deadline', () => {
    render(<ChattyCalls />)
    fireEvent.change(screen.getByLabelText(/Round trip/), {
      target: { value: '30' },
    })
    expect(
      screen.getByText(/one after another:/).parentElement,
    ).toHaveTextContent(
      '300 × 2 × 30 ms = 18.0 s, inside the 30-second deadline',
    )
  })
})

describe('EightOnThePath', () => {
  it("carries the lab's eight measurements", () => {
    const { container } = render(<EightOnThePath />)
    const words = [...container.querySelectorAll('text')].map(
      (text) => text.textContent ?? '',
    )
    for (const note of [
      '1. reliable: 1 call in 5 slowed by 1 s',
      '2. latency: 80 ms a round trip',
      '3. bandwidth: a 4 Mbit/s pipe',
      '7. cost: 1,350,000 bytes for 7,359',
      '8. homogeneous: mtu 1400 among 1500s',
    ]) {
      expect(words).toContain(note)
    }
  })
})
