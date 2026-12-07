import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import AliasAndCopy from './alias-and-copy.tsx'
import ArrayAxes from './array-axes.tsx'
import BinarySearchHalving from './binary-search-halving.tsx'
import CallStack from './call-stack.tsx'
import ChainRulePasses from './chain-rule-passes.tsx'
import ElifChain from './elif-chain.tsx'
import GridIndex from './grid-index.tsx'
import HeapInAList from './heap-in-a-list.tsx'
import MatrixColumns from './matrix-columns.tsx'
import Neuron from './neuron.tsx'
import NormalCurve from './normal-curve.tsx'
import OverfittingCurves from './overfitting-curves.tsx'
import SigmoidSlope from './sigmoid-slope.tsx'
import SliceBoundaries from './slice-boundaries.tsx'

/**
 * The drawings in the Python and ML lessons. Each shows its lesson's own
 * example, so each is held here to the numbers and words that lesson
 * prints: if a lesson's example changes, its picture has to change too.
 * (That every figure draws at all is checked in Figure.test.tsx.)
 */
const DRAWINGS = [
  {
    name: 'slice-boundaries',
    Drawing: SliceBoundaries,
    // "Strings as sequences": word = "planet", word[0:4], word[-2:].
    shows: [
      'word[0:4]',
      'cut 0 to cut 4: plan',
      'word[-2:]',
      'the last two: et',
    ],
  },
  {
    name: 'alias-and-copy',
    Drawing: AliasAndCopy,
    // "References and mutation", the recap: a = [1, 2, 3], b = a or list(a).
    shows: ['b = a', 'b = list(a)', '[1, 2, 3]', '[1, 2, 3, 4]'],
  },
  {
    name: 'call-stack',
    Drawing: CallStack,
    // "Scope and the call stack": total(10) is 24, by way of add_tax's 12.
    shows: ['1. total starts', '2. add_tax starts', 'result = 24'],
  },
  {
    name: 'grid-index',
    Drawing: GridIndex,
    // "Nested data": seats[1][0] is "B1".
    shows: ['seats[0]', 'seats[1]', 'A3', 'B1'],
  },
  {
    name: 'elif-chain',
    Drawing: ElifChain,
    // "if, elif and else": 95 prints Top marks.
    shows: ['score = 95', 'score >= 90 ?', 'print("Top marks")', 'else'],
  },
  {
    name: 'matrix-columns',
    Drawing: MatrixColumns,
    // "Matrices as transformations": A @ [2, 1] is [7, 2].
    shows: ['A @ [2, 1]', '= [7, 2]', '[1, 2]'],
  },
  {
    name: 'array-axes',
    Drawing: ArrayAxes,
    // "NumPy arrays": week.sum(axis=0) and week.max(axis=1).
    shows: ['18.5', '13.0', '30.5', '35.5', '32.5', '21.0', '14.5'],
  },
  {
    name: 'chain-rule-passes',
    Drawing: ChainRulePasses,
    // "The chain rule": y = log(x² + 3) at x = 1.
    shows: ['v = 4', 'y = 1.386', 'dy/dv = 0.25', 'dy/dx = 0.5'],
  },
  {
    name: 'normal-curve',
    Drawing: NormalCurve,
    // "Random variables and distributions": mean 500, standard deviation 4.
    shows: [
      '496 to 504: about 68% of bags',
      '492 to 508: about 95%',
      '488 to 512: about 99.7%',
    ],
  },
  {
    name: 'neuron',
    Drawing: Neuron,
    // "Neurons and layers": inputs 3 and 1, weights 2 and -4, bias -1.
    shows: ['3 × 2 = 6', '1 × -4 = -4', 'bias -1', 'z = 1', 'max(z, 0)'],
  },
  {
    name: 'binary-search-halving',
    Drawing: BinarySearchHalving,
    // "Sorting and searching": the search for parcel 196.
    shows: [
      'Round 1: index 6 holds 175, too small, so look right.',
      'Round 2: index 9 holds 203, too large, so look left.',
      'Round 3: index 7 holds 181, too small, so look right.',
      'Round 4: index 8 holds 196, found.',
    ],
  },
  {
    name: 'heap-in-a-list',
    Drawing: HeapInAList,
    // "Trees and heaps": [8, 12, 19, 47, 25, 31].
    shows: ['index 0', 'index 5', '47', '31'],
  },
  {
    name: 'overfitting-curves',
    Drawing: OverfittingCurves,
    // "Regularization": the validation loss is lowest at epoch 28.
    shows: ['epoch 28: validation loss', 'training loss', 'validation loss'],
  },
  {
    name: 'sigmoid-slope',
    Drawing: SigmoidSlope,
    // "Derivatives": slope 0.25 at 0, 0.000045 at 10.
    shows: ['at 0: slope 0.25,', 'at 10: slope 0.000045,'],
  },
]

describe('the drawings in the Python and ML lessons', () => {
  it.each(DRAWINGS)(
    '"$name" shows its lesson\'s example',
    ({ Drawing, shows }) => {
      const { container } = render(<Drawing />)
      const svg = container.querySelector('svg')
      // Screen readers hear the lesson's alt text, not the drawing.
      expect(svg).toHaveAttribute('aria-hidden', 'true')
      const words = [...container.querySelectorAll('text')].map((text) =>
        text.textContent?.replace(/\s+/g, ' ').trim(),
      )
      for (const piece of shows) expect(words).toContain(piece)
    },
  )

  it('draws nothing at a place that is not a number', () => {
    // A slip in a scale shows up as "NaN" in a path or a position.
    for (const { Drawing } of DRAWINGS) {
      const { container } = render(<Drawing />)
      expect(container.innerHTML).not.toMatch(/NaN|undefined|Infinity/)
    }
  })

  it('the heap drawn is a heap, and the search ends on its target', () => {
    // The two pictures whose shape is a claim, checked against the rule.
    const heap = [8, 12, 19, 47, 25, 31]
    heap.forEach((value, index) => {
      if (index > 0) {
        expect(heap[Math.floor((index - 1) / 2)]).toBeLessThanOrEqual(value)
      }
    })
    const shelf = [
      104, 117, 123, 138, 150, 162, 175, 181, 196, 203, 219, 224, 240,
    ]
    const looks: number[] = []
    let lo = 0
    let hi = shelf.length - 1
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2)
      looks.push(mid)
      if (shelf[mid] === 196) break
      if (shelf[mid] < 196) lo = mid + 1
      else hi = mid - 1
    }
    expect(looks).toEqual([6, 9, 7, 8])
  })
})
