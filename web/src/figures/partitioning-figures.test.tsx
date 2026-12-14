import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import HashRing from './hash-ring.tsx'
import PartitionStrategies from './partition-strategies.tsx'
import { counts, hash, KEYS, moved, place } from './ring.ts'

/**
 * The two figures of "Partitioning", held to the numbers the lesson quotes:
 * going from 4 nodes to 5, hash mod N moves 810 of 1,000 sample keys, a
 * ring with one point a node 118 (all to the newcomer, from one
 * neighbour), and a ring with 64 points a node 216, about a fifth.
 */

describe('the ring sums', () => {
  it('hash the same way every time', () => {
    expect(hash('basket:1')).toBe(hash('basket:1'))
    expect(hash('basket:1')).not.toBe(hash('basket:2'))
  })

  it('place every key on a node', () => {
    for (const p of ['mod', 'ring', 'vnodes'] as const) {
      for (let n = 3; n <= 8; n++) {
        const total = counts(p, n).reduce((a, b) => a + b, 0)
        expect(total).toBe(KEYS)
      }
    }
  })

  it('move about N−1 in N keys under hash mod N', () => {
    expect(moved('mod', 5)).toBe(810)
    for (let n = 4; n <= 8; n++) {
      expect(moved('mod', n) / KEYS).toBeGreaterThan((n - 1) / n - 0.05)
      expect(moved('mod', n) / KEYS).toBeLessThan((n - 1) / n + 0.05)
    }
  })

  it('move keys only to the newcomer on a ring', () => {
    for (const p of ['ring', 'vnodes'] as const) {
      for (let n = 4; n <= 8; n++) {
        const before = place(p, n - 1)
        const after = place(p, n)
        after.forEach((node, i) => {
          if (node !== before[i]) expect(node).toBe(n - 1)
        })
      }
    }
    expect(moved('ring', 5)).toBe(118)
    expect(counts('ring', 4)).toEqual([213, 242, 343, 202])
    expect(counts('ring', 5)).toEqual([213, 242, 343, 84, 118])
  })

  it('move about a fifth, and keep shares near even, with 64 points a node', () => {
    expect(moved('vnodes', 5)).toBe(216)
    expect(counts('vnodes', 4)).toEqual([248, 255, 259, 238])
    expect(counts('vnodes', 5)).toEqual([214, 216, 170, 184, 216])
    for (let n = 3; n <= 8; n++) {
      for (const share of counts('vnodes', n)) {
        expect(share).toBeGreaterThan((0.6 * KEYS) / n)
        expect(share).toBeLessThan((1.4 * KEYS) / n)
      }
    }
  })
})

describe('HashRing', () => {
  it("opens on the lesson's example and says it in words", () => {
    render(<HashRing />)
    expect(screen.getByText(/4 nodes to 5/).parentElement).toHaveTextContent(
      '4 nodes to 5, hash mod N: 810 of 1,000 keys changed node.',
    )
  })

  it('follows the placement and the slider', () => {
    render(<HashRing />)
    fireEvent.click(screen.getByLabelText('a ring, 64 points a node'))
    expect(screen.getByText(/4 nodes to 5/).parentElement).toHaveTextContent(
      '216 of 1,000 keys changed node',
    )
    fireEvent.change(screen.getByLabelText(/Nodes/), {
      target: { value: '8' },
    })
    expect(screen.getByText(/7 nodes to 8/)).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(9)
  })
})

describe('PartitionStrategies', () => {
  it('cuts the same twelve orders three ways', () => {
    const { container } = render(<PartitionStrategies />)
    const items = [...container.querySelectorAll('li')].map(
      (li) => li.textContent ?? '',
    )
    expect(items).toHaveLength(36)
    expect(items.filter((t) => t.endsWith('GB'))).toHaveLength(24)
    expect(screen.getByText('every new order')).toBeInTheDocument()
    expect(screen.getByText('8 of 12')).toBeInTheDocument()
  })
})
