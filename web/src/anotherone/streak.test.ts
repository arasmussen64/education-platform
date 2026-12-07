import { describe, expect, it } from 'vitest'
import type { Attempt } from '../followups/followUps.ts'
import { itemKey } from '../progress/itemStates.ts'
import {
  type AnswerMark,
  answerMarks,
  marksOnCard,
  STREAK_GOAL,
  streakOf,
} from './streak.ts'

let minute = 0

/** An answer on a set of numbers (null is the item's own), a minute apart. */
function mark(correct: boolean, variant: string | null = null): AnswerMark {
  minute += 1
  const at = `2026-12-07T10:${String(minute % 60).padStart(2, '0')}:00.000Z`
  return { correct, variant, at }
}

describe('streakOf: right twice in a row on different numbers', () => {
  it('is 0 with no answers, and 1 after one right answer', () => {
    expect(streakOf([])).toBe(0)
    expect(streakOf([mark(true)])).toBe(1)
    expect(streakOf([mark(true, 'b')])).toBe(1)
  })

  it('is met by two right answers running on different numbers', () => {
    expect(streakOf([mark(true), mark(true, 'b')])).toBe(STREAK_GOAL)
    expect(streakOf([mark(true, 'b'), mark(true, 'c')])).toBe(STREAK_GOAL)
    expect(streakOf([mark(true, 'c'), mark(true)])).toBe(STREAK_GOAL)
  })

  it("doesn't count the same numbers twice: the answer was just on the page", () => {
    expect(streakOf([mark(true, 'b'), mark(true, 'b')])).toBe(1)
    expect(streakOf([mark(true), mark(true), mark(true)])).toBe(1)
    // And it takes nothing away: other numbers next still meet the goal.
    expect(streakOf([mark(true), mark(true), mark(true, 'b')])).toBe(2)
  })

  it('starts over after a wrong answer', () => {
    expect(streakOf([mark(true), mark(false, 'b')])).toBe(0)
    expect(streakOf([mark(true), mark(false, 'b'), mark(true, 'c')])).toBe(1)
    expect(
      streakOf([mark(true), mark(false, 'b'), mark(true, 'c'), mark(true)]),
    ).toBe(2)
    // Right, wrong, right is never two in a row.
    expect(streakOf([mark(true), mark(false, 'b'), mark(true, 'b')])).toBe(1)
  })

  it('stays met once met, whatever comes after', () => {
    const met = [mark(true), mark(true, 'b')]
    expect(streakOf([...met, mark(false, 'c')])).toBe(STREAK_GOAL)
    expect(streakOf([...met, mark(false, 'c'), mark(false)])).toBe(STREAK_GOAL)
  })
})

function answer(overrides: Partial<Attempt>): Attempt {
  minute += 1
  return {
    id: `answer-${minute}`,
    type: 'answer',
    topic_id: 'fin.money.compounding',
    item_id: 'estimate-growth',
    correct: true,
    occurred_at: `2026-12-07T11:${String(minute % 60).padStart(2, '0')}:00.000Z`,
    ...overrides,
  }
}

describe('answerMarks', () => {
  const key = itemKey('fin.money.compounding', 'estimate-growth')

  it("lists each item's answers oldest first, with their numbers", () => {
    const late = answer({
      variant: 'b',
      occurred_at: '2026-12-07T15:00:00.000Z',
    })
    const early = answer({
      correct: false,
      occurred_at: '2026-12-06T15:00:00.000Z',
    })
    const other = answer({ item_id: 'mcq-rate' })
    const marks = answerMarks([late, other, early])
    expect(marks.get(key)).toEqual([
      { correct: false, variant: null, at: '2026-12-06T15:00:00.000Z' },
      { correct: true, variant: 'b', at: '2026-12-07T15:00:00.000Z' },
    ])
    expect(
      marks.get(itemKey('fin.money.compounding', 'mcq-rate')),
    ).toHaveLength(1)
  })

  it('leaves out the placement test, Checks and review sessions', () => {
    const marks = answerMarks([
      answer({ context: 'placement' }),
      answer({ type: 'code_check' }),
      answer({ type: 'review', item_id: 'review', rating: 'good' }),
    ])
    expect(marks.size).toBe(0)
  })
})

describe('marksOnCard', () => {
  it("counts an answer given on the card once, though it's saved too", () => {
    const before = {
      correct: true,
      variant: null,
      at: '2026-12-06T09:00:00.000Z',
    }
    const given = {
      correct: true,
      variant: 'b',
      at: '2026-12-07T09:05:00.000Z',
    }
    const opened = '2026-12-07T09:00:00.000Z'
    // Signed in: the answer given here has reached the saved list as well.
    expect(marksOnCard([before, given], opened, [given])).toEqual([
      before,
      given,
    ])
    // Signed out: nothing is saved, so the card's own answers are all.
    expect(marksOnCard(undefined, opened, [given])).toEqual([given])
  })
})
