import { describe, expect, it } from 'vitest'
import { ESTIMATE, ESTIMATE_WITH_VARIANTS } from '../test/fakeContent.tsx'
import {
  acceptedRange,
  estimateAtTurn,
  estimateOnDay,
  formatNear,
  formatNumber,
  isPercentUnit,
  matchingMistake,
  NOT_A_NUMBER,
  readNumber,
  relativeError,
  turnOnDay,
  withinTolerance,
  withUnit,
} from './estimates.ts'
import type { EstimateItem } from './types.ts'

const read = (typed: string, unit = 'core licences') => readNumber(typed, unit)

describe('readNumber', () => {
  it.each([
    ['1168', 1168],
    ['  27.5 ', 27.5],
    ['1,168', 1168],
    ['1,168,000.25', 1168000.25],
    ['.5', 0.5],
    ['$1,168', 1168],
    ['€ 12', 12],
    ['-3', -3],
    ['−3', -3],
    ['-$5', -5],
    ['+5', 5],
  ])('reads %j as %d', (typed, number) => {
    expect(read(typed)).toEqual({ ok: true, number })
  })

  it.each([
    'about 1200',
    '1.2k',
    '1e3',
    '1 168',
    // In much of Europe these mean 11.68 and 1168.5: too risky to guess.
    '11,68',
    '1.168,50',
    '27,5',
    '$-5',
    '28 licences',
    '1'.padEnd(400, '0'),
  ])('refuses %j, saying how to type a number', (typed) => {
    expect(read(typed)).toEqual({ ok: false, message: NOT_A_NUMBER })
  })

  it('asks for a number when the box is empty', () => {
    expect(read('   ')).toEqual({ ok: false, message: 'Type a number first.' })
  })

  it('takes a % after a percentage, and nowhere else', () => {
    expect(read('15%', '%')).toEqual({ ok: true, number: 15 })
    expect(read('15 %', 'percent saved')).toEqual({ ok: true, number: 15 })
    expect(read('15%', 'dollars a month')).toEqual({
      ok: false,
      message: 'Leave out the %: the answer is in dollars a month.',
    })
  })
})

describe('isPercentUnit', () => {
  it('knows a percentage from its unit', () => {
    expect(isPercentUnit('%')).toBe(true)
    expect(isPercentUnit('% of the vCPUs')).toBe(true)
    expect(isPercentUnit('Percent')).toBe(true)
    expect(isPercentUnit('percentage points')).toBe(true)
    expect(isPercentUnit('dollars')).toBe(false)
    expect(isPercentUnit('percentile')).toBe(false)
  })
})

const exact: EstimateItem = {
  ...ESTIMATE,
  answer: 28,
  tolerance: { absolute: 0 },
}
const withinATenth: EstimateItem = {
  ...ESTIMATE,
  answer: 27.5,
  tolerance: { absolute: 0.1 },
}

describe('withinTolerance', () => {
  it('takes a percentage of the answer, edges included', () => {
    // 10% of 87.6 is 8.76.
    expect(withinTolerance(78.84, ESTIMATE)).toBe(true)
    expect(withinTolerance(96.36, ESTIMATE)).toBe(true)
    expect(withinTolerance(78.83, ESTIMATE)).toBe(false)
    expect(withinTolerance(73, ESTIMATE)).toBe(false)
  })

  it('takes an absolute amount either side, and 0 means exactly', () => {
    expect(withinTolerance(28, exact)).toBe(true)
    expect(withinTolerance(28.0001, exact)).toBe(false)
    // 27.4 - 27.5 is -0.10000000000000142 in binary, a hair past 0.1.
    expect(withinTolerance(27.4, withinATenth)).toBe(true)
    expect(withinTolerance(27.6, withinATenth)).toBe(true)
    expect(withinTolerance(27.39, withinATenth)).toBe(false)
  })

  it('stays exact for a big exact answer', () => {
    const bytes: EstimateItem = {
      ...exact,
      answer: 17_179_869_184,
      unit: 'bytes',
    }
    expect(withinTolerance(17_179_869_184, bytes)).toBe(true)
    expect(withinTolerance(17_179_869_183, bytes)).toBe(false)
    expect(withinTolerance(17_179_869_170, bytes)).toBe(false)
  })
})

describe('acceptedRange and relativeError', () => {
  it('give the edges, and how far off as a share of the answer', () => {
    const [low, high] = acceptedRange(ESTIMATE)
    expect(low).toBeCloseTo(78.84)
    expect(high).toBeCloseTo(96.36)
    expect(relativeError(73, 87.6)).toBeCloseTo(-0.1667, 4)
    expect(relativeError(-2, -1)).toBe(-1)
    expect(relativeError(5, 0)).toBeNull()
  })
})

describe('matchingMistake', () => {
  it('matches a number within half a percent of a mistake, the nearest first', () => {
    expect(matchingMistake(73, ESTIMATE.mistakes)?.id).toBe('vm-only')
    expect(matchingMistake(73.3, ESTIMATE.mistakes)?.id).toBe('vm-only')
    expect(matchingMistake(74, ESTIMATE.mistakes)).toBeNull()
    expect(matchingMistake(2.88, ESTIMATE.mistakes)?.id).toBe('one-day')
    const close = [
      { id: 'a', value: 100, working: '', why: '' },
      { id: 'b', value: 100.6, working: '', why: '' },
    ]
    expect(matchingMistake(100.4, close)?.id).toBe('b')
  })
})

describe('showing numbers', () => {
  it('writes thousands with commas, and hides binary noise', () => {
    expect(formatNumber(1916)).toBe('1,916')
    expect(formatNumber(0.1 + 0.2)).toBe('0.3')
    expect(formatNear(87.6 * 0.9, 87.6)).toBe('78.84')
    expect(withUnit('28', 'core licences')).toBe('28 core licences')
    expect(withUnit('20', '%')).toBe('20%')
  })
})

describe('estimateOnDay', () => {
  const withVariants: EstimateItem = {
    ...ESTIMATE,
    variants: [
      {
        id: 'b',
        prompt: 'A VM costs $0.20 an hour, and its disk $0.05. 730 hours.',
        given: { vm: 0.2, disk: 0.05, hours: 730 },
        answer: 182.5,
        mistakes: [
          { id: 'vm-only', value: 146, why: 'The VM alone, at $0.20.' },
          { id: 'one-day', value: 6, why: 'One day, at $0.25 an hour.' },
        ],
        explanation: '(0.20 + 0.05) × 730 = 182.50 dollars.',
      },
      {
        id: 'c',
        prompt: 'A VM costs $0.30 an hour, and its disk $0.10. 730 hours.',
        given: { vm: 0.3, disk: 0.1, hours: 730 },
        answer: 292,
        mistakes: [
          { id: 'vm-only', value: 219, why: 'The VM alone, at $0.30.' },
          { id: 'one-day', value: 9.6, why: 'One day, at $0.40 an hour.' },
        ],
        explanation: '(0.30 + 0.10) × 730 = 292 dollars.',
      },
    ],
  }
  const days = ['2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09']

  it('leaves an item with one set of numbers as it is', () => {
    for (const day of days) {
      expect(estimateOnDay(ESTIMATE, day)).toEqual({
        item: ESTIMATE,
        variant: null,
      })
    }
  })

  it('takes the sets in turn, a day each, then starts again', () => {
    const asked = days.map((day) => estimateOnDay(withVariants, day).variant)
    // Three days running hold all three sets, in some order.
    expect(new Set(asked.slice(0, 3))).toEqual(new Set([null, 'b', 'c']))
    expect(asked[3]).toBe(asked[0])
  })

  it('asks the same numbers all day', () => {
    expect(estimateOnDay(withVariants, '2026-12-06')).toEqual(
      estimateOnDay(withVariants, '2026-12-06'),
    )
  })

  it("asks a variant in full: its prompt, numbers and answer, the item's workings", () => {
    const day = days.find(
      (each) => estimateOnDay(withVariants, each).variant === 'b',
    )
    const { item } = estimateOnDay(withVariants, day ?? '')
    expect(item.id).toBe(ESTIMATE.id)
    expect(item.prompt).toContain('$0.20')
    expect(item.given).toEqual({ vm: 0.2, disk: 0.05, hours: 730 })
    expect(item.answer).toBe(182.5)
    expect(item.working).toBe(ESTIMATE.working)
    expect(item.tolerance).toEqual(ESTIMATE.tolerance)
    expect(item.explanation).toContain('182.50')
    expect(item.mistakes).toEqual([
      {
        id: 'vm-only',
        value: 146,
        working: 'vm * hours',
        why: 'The VM alone, at $0.20.',
      },
      {
        id: 'one-day',
        value: 6,
        working: '(vm + disk) * 24',
        why: 'One day, at $0.25 an hour.',
      },
    ])
    // And it's graded by those numbers.
    expect(withinTolerance(182.5, item)).toBe(true)
    expect(withinTolerance(87.6, item)).toBe(false)
  })

  it("shows a variant's own working where it states one", () => {
    const [b, c] = withVariants.variants ?? []
    if (!b || !c) throw new Error('the fixture has two variants')
    const [first, second] = b.mistakes
    if (!first || !second) throw new Error('the fixture has two mistakes')
    const own: EstimateItem = {
      ...withVariants,
      variants: [
        {
          ...b,
          working: '0.25 * 730',
          mistakes: [{ ...first, working: '0.20 * 730' }, second],
        },
        c,
      ],
    }
    const asked = estimateAtTurn(own, 1).item
    expect(asked.working).toBe('0.25 * 730')
    expect(asked.mistakes.map((mistake) => mistake.working)).toEqual([
      '0.20 * 730',
      '(vm + disk) * 24',
    ])
    // The next variant states none, so it shows the item's.
    expect(estimateAtTurn(own, 2).item.working).toBe(ESTIMATE.working)
  })

  it("doesn't change every item's numbers on the same day", () => {
    const other = { ...withVariants, id: 'estimate-cosu' }
    expect(estimateOnDay(other, '2026-12-06').variant).not.toBe(
      estimateOnDay(withVariants, '2026-12-06').variant,
    )
  })
})

describe('estimateAtTurn, which "Another one" steps through', () => {
  const item = ESTIMATE_WITH_VARIANTS

  it("takes the item's own numbers, then each variant, then goes round", () => {
    const asked = [0, 1, 2, 3, 4].map(
      (turn) => estimateAtTurn(item, turn).variant,
    )
    expect(asked).toEqual([null, 'b', 'c', null, 'b'])
  })

  it('never asks the same numbers twice running, from any day', () => {
    for (const day of ['2026-12-06', '2026-12-07', '2026-12-08']) {
      const start = turnOnDay(item, day)
      expect(estimateAtTurn(item, start)).toEqual(estimateOnDay(item, day))
      for (let presses = 0; presses < 7; presses += 1) {
        const before = estimateAtTurn(item, start + presses)
        const after = estimateAtTurn(item, start + presses + 1)
        expect(after.variant).not.toBe(before.variant)
        expect(after.item.answer).not.toBe(before.item.answer)
      }
    }
  })

  it('has nowhere to go for an item with one set of numbers', () => {
    expect(turnOnDay(ESTIMATE, '2026-12-07')).toBe(0)
    expect(estimateAtTurn(ESTIMATE, 5)).toEqual({
      item: ESTIMATE,
      variant: null,
    })
  })
})
