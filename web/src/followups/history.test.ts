import { describe, expect, it, vi } from 'vitest'
import { eventRow } from '../test/fakeEvents.ts'
import {
  fetchAttempts,
  localAttempt,
  mergeAttempts,
  PAGE_SIZE,
  toAttempt,
} from './history.ts'

// A stand-in for Supabase's query builder: every call returns the builder,
// and range() answers with the next page from `pages`.
const pages = vi.hoisted(() => ({
  rows: [] as unknown[][],
  ranges: [] as number[][],
  filters: [] as unknown[][],
}))
vi.mock('../supabase/client.ts', () => {
  const builder = {
    from: () => builder,
    select: () => builder,
    in: () => builder,
    not: () => builder,
    eq: (column: string, value: unknown) => {
      pages.filters.push([column, value])
      return builder
    },
    order: () => builder,
    range: (from: number, to: number) => {
      pages.ranges.push([from, to])
      return Promise.resolve({ data: pages.rows.shift() ?? [], error: null })
    },
  }
  return { getSupabase: () => builder }
})

function row(id: number, overrides: Record<string, unknown> = {}) {
  return {
    id: `event-${id}`,
    type: 'answer',
    topic_id: 'py.variables',
    item_id: 'mcq-1',
    correct: true,
    occurred_at: '2026-11-06T18:35:57.823+00:00',
    ...overrides,
  }
}

describe('toAttempt', () => {
  it('keeps graded answers and Checks, in one time format', () => {
    expect(toAttempt(row(1))).toEqual({
      id: 'event-1',
      type: 'answer',
      topic_id: 'py.variables',
      item_id: 'mcq-1',
      correct: true,
      occurred_at: '2026-11-06T18:35:57.823Z',
    })
  })

  it('keeps how long an attempt took, when the row says', () => {
    expect(toAttempt(row(1, { duration_ms: 41200 }))?.duration_ms).toBe(41200)
    expect(toAttempt(row(2, { duration_ms: null }))).not.toHaveProperty(
      'duration_ms',
    )
  })

  it('keeps which tests a Check failed, when its tests ran', () => {
    const checked = { type: 'code_check', correct: false, status: 'ok' }
    expect(
      toAttempt(row(1, { ...checked, failing: ['test_tip'] }))?.failing,
    ).toEqual(['test_tip'])
    // Not when the tests couldn't run, and never for answers.
    expect(
      toAttempt(row(1, { ...checked, status: 'error', failing: [] }))?.failing,
    ).toBeUndefined()
    expect(
      toAttempt(row(1, { status: 'ok', failing: ['test_tip'] }))?.failing,
    ).toBeUndefined()
  })

  it('keeps graded explanations, which count toward progress', () => {
    expect(
      toAttempt(row(1, { type: 'explain_submit', item_id: 'explain' })),
    ).toMatchObject({ type: 'explain_submit', item_id: 'explain' })
    // Saved but not graded (say, the AI was paused): not an attempt.
    expect(
      toAttempt(
        row(1, { type: 'explain_submit', item_id: 'explain', correct: null }),
      ),
    ).toBeNull()
  })

  it('keeps finished review sessions, with their rating', () => {
    const attempt = toAttempt(
      row(5, {
        type: 'review',
        item_id: 'review',
        correct: false,
        rating: 'hard',
      }),
    )
    expect(attempt).toMatchObject({ type: 'review', rating: 'hard' })
    // A review without a rating can't be used.
    expect(toAttempt(row(6, { type: 'review', item_id: 'review' }))).toBeNull()
    expect(
      toAttempt(row(7, { type: 'review', item_id: 'review', rating: 'easy' })),
    ).toBeNull()
  })

  it('skips events that are not graded attempts', () => {
    expect(toAttempt(row(1, { type: 'lesson_view' }))).toBeNull()
    expect(toAttempt(row(1, { type: 'code_run', correct: null }))).toBeNull()
    expect(toAttempt(row(1, { item_id: null }))).toBeNull()
  })

  it("leaves out Checks saved as wrong that couldn't run", () => {
    // Before 2026-11-11 these were saved with correct false.
    const check = { type: 'code_check', correct: false }
    expect(toAttempt(row(1, { ...check, outcome: 'failed' }))).toBeNull()
    expect(
      toAttempt(
        row(2, {
          ...check,
          outcome: 'done',
          status: 'error',
          message: "The tests couldn't be loaded. SyntaxError",
        }),
      ),
    ).toBeNull()
    expect(
      toAttempt(row(3, { ...check, outcome: 'done', status: 'ok', total: 0 })),
    ).toBeNull()
    // The learner's own code failing to load, or failing tests, still count.
    expect(
      toAttempt(
        row(4, {
          ...check,
          outcome: 'done',
          status: 'error',
          message: 'Your code has a syntax error',
        }),
      ),
    ).not.toBeNull()
    expect(
      toAttempt(row(5, { ...check, outcome: 'done', status: 'ok', total: 3 })),
    ).not.toBeNull()
    // Older Checks saved no outcome at all: they ran, as they always counted.
    expect(toAttempt(row(6, check))).not.toBeNull()
  })

  it("keeps the learner's recorded day, when the event has one", () => {
    expect(toAttempt(row(1, { local_day: '2026-11-06' }))?.local_day).toBe(
      '2026-11-06',
    )
    expect(toAttempt(row(2))).not.toHaveProperty('local_day')
  })

  it('marks a quick-check answer, which the server reads out as text', () => {
    expect(toAttempt(row(1, { quick_check: 'true' }))?.quick_check).toBe(true)
    expect(toAttempt(row(2))).not.toHaveProperty('quick_check')
  })
})

describe('which numbers an estimate was asked with', () => {
  it("keeps an answer's variant, from the server and from this device", () => {
    expect(toAttempt(row(1, { variant: 'b' }))?.variant).toBe('b')
    // The item's own numbers save no variant at all.
    expect(toAttempt(row(2))).not.toHaveProperty('variant')
    const answer = eventRow({
      type: 'answer',
      correct: true,
      data: { number: 182.5, variant: 'b' },
    })
    expect(localAttempt(answer)?.variant).toBe('b')
  })
})

describe('localAttempt', () => {
  it("reads which tests failed from the event's data", () => {
    const row = eventRow({
      type: 'code_check',
      correct: false,
      data: { code: 'print()', status: 'ok', failing: ['test_tip'] },
    })
    expect(localAttempt(row)?.failing).toEqual(['test_tip'])
  })

  it("reads the recorded day, and leaves out a Check that couldn't run", () => {
    const answer = eventRow({
      type: 'answer',
      correct: true,
      data: { local_day: '2026-11-06', utc_offset_minutes: -480 },
    })
    expect(localAttempt(answer)?.local_day).toBe('2026-11-06')
    const failed = eventRow({
      type: 'code_check',
      correct: false,
      data: { code: 'print()', outcome: 'failed' },
    })
    expect(localAttempt(failed)).toBeNull()
  })

  it('reads the quick-check mark from the data', () => {
    const answer = eventRow({
      type: 'answer',
      correct: true,
      data: { quick_check: true, choice: 0 },
    })
    expect(localAttempt(answer)?.quick_check).toBe(true)
  })
})

describe('mergeAttempts', () => {
  it('keeps each event once, oldest first', () => {
    const early = toAttempt(row(1, { occurred_at: '2026-11-05T10:00:00Z' }))!
    const late = toAttempt(row(2, { occurred_at: '2026-11-06T10:00:00Z' }))!
    expect(mergeAttempts([late, early], [early])).toEqual([early, late])
  })
})

describe('fetchAttempts', () => {
  it('reads every page until a short one', async () => {
    pages.ranges = []
    pages.rows = [
      Array.from({ length: PAGE_SIZE }, (_, index) => row(index)),
      [row(PAGE_SIZE)],
    ]
    const attempts = await fetchAttempts()
    expect(attempts).toHaveLength(PAGE_SIZE + 1)
    expect(pages.ranges).toEqual([
      [0, PAGE_SIZE - 1],
      [PAGE_SIZE, 2 * PAGE_SIZE - 1],
    ])
  })
})

describe('fetchAttempts for one topic', () => {
  it('asks the server for that topic only', async () => {
    pages.filters = []
    pages.rows = [[row(1)]]
    expect(await fetchAttempts('py.variables')).toHaveLength(1)
    expect(pages.filters).toEqual([['topic_id', 'py.variables']])
  })
})
