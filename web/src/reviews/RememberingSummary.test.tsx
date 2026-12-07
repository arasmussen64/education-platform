import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { progressOf } from '../progress/progress.ts'
import type { ProgressState } from '../progress/useProgress.ts'
import { fakeTopic } from '../test/fakeContent.tsx'
import { RememberingSummary } from './RememberingSummary.tsx'

// Every time here is given, and nothing reads the clock, so these tests
// don't expire.
const day = (n: number) =>
  new Date(Date.UTC(2026, 0, 1, 12) + n * 86_400_000).toISOString()

/**
 * A learner's history: `count` topics, each Learned on day 0 and reviewed
 * once, `after` days later; the first `remembered` of them rated Good, the
 * rest Again. A topic just Learned has a stability of 3.7 days, so a review
 * 4 days on was predicted at about 89%, and one 12 days on at about 75%.
 */
function history(count: number, remembered: number, after: number, from = 0) {
  const topics = Array.from({ length: count }, (_, index) =>
    fakeTopic({ id: `csa.t${from + index}`, prerequisites: [] }),
  )
  const events = topics.flatMap((topic, index) => [
    ...(
      [
        ['code_check', 'build-hello'],
        ['code_check', 'debug-hello'],
        ['explain_submit', null],
      ] as const
    ).map(([type, item_id]) => ({
      type,
      topic_id: topic.id,
      item_id,
      correct: true,
      occurred_at: day(0),
    })),
    {
      type: 'review' as const,
      topic_id: topic.id,
      item_id: 'review',
      correct: index < remembered,
      rating: index < remembered ? ('good' as const) : ('again' as const),
      occurred_at: day(after),
    },
  ])
  return { topics, events }
}

/** The state useProgress gives once the history has loaded. */
function ready(...parts: ReturnType<typeof history>[]): ProgressState {
  const progress = progressOf(
    parts.flatMap((part) => part.topics),
    parts.flatMap((part) => part.events),
  )
  // Only the progress and the curve are read; the rest of the state is
  // left out, which is why this needs a cast.
  return {
    status: 'ready',
    progress,
    personalCurve: { multiplier: 1, reviews: 0 },
  } as unknown as ProgressState
}

describe('"Are you remembering?"', () => {
  it('asks a signed-out visitor to sign in', () => {
    render(<RememberingSummary progress={{ status: 'signed-out' }} />)
    expect(
      screen.getByRole('heading', { name: 'Are you remembering?' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/Sign in to see this/)).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('says so while the reviews load, and when they cannot', () => {
    const { rerender } = render(
      <RememberingSummary progress={{ status: 'loading' }} />,
    )
    expect(screen.getByText(/Working it out/)).toBeInTheDocument()
    rerender(
      <RememberingSummary progress={{ status: 'failed', retry: () => {} }} />,
    )
    expect(screen.getByText(/couldn't load/)).toBeInTheDocument()
  })

  it('says there are too few reviews, and draws no table from them', () => {
    render(<RememberingSummary progress={ready(history(6, 5, 4))} />)
    expect(
      screen.getByText(
        "You've taken 6 reviews so far. This needs 20 before it can say anything that isn't chance; 14 more to go.",
      ),
    ).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('reads the reviews in a sentence and shows each group in a table', () => {
    // 20 reviews predicted at about 89%, 17 remembered; 4 at about 75%, 1
    // remembered.
    render(
      <RememberingSummary
        progress={ready(history(20, 17, 4), history(4, 1, 12, 100))}
      />,
    )
    expect(
      screen.getByText(
        /^Across your 24 reviews, the app expected you to remember about 87%\. You remembered 75% \(18 of 24\)\./,
      ),
    ).toBeInTheDocument()
    const rows = within(screen.getByRole('table')).getAllByRole('row')
    // What a screen reader is given: every cell but the bars, which are
    // hidden from it because they repeat the numbers.
    const cells = rows.map((row) =>
      [...row.querySelectorAll('th, td:not([aria-hidden])')].map(
        (cell) => cell.textContent,
      ),
    )
    expect(cells).toEqual([
      ['The app expected', 'Reviews', 'You remembered'],
      ['Under 70%', '0', 'None yet'],
      ['70% to 80%', '4', '1 of 4, too few to say'],
      ['80% to 90%', '20', '85% (17 of 20)'],
      ['90% to 100%', '0', 'None yet'],
    ])
  })
})
