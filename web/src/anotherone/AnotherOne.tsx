import { SECONDARY_BUTTON } from '../components/styles.ts'
import { STREAK_GOAL } from './streak.ts'

type Props = {
  /** How far along the goal the learner is: 0 to STREAK_GOAL. */
  streak: number
  /** True once the numbers on screen have been answered. */
  answered: boolean
  /** Asks for the same question with the next set of numbers. */
  onAnother: () => void
}

/**
 * Under an estimate that has more than one set of numbers, in practice: a
 * small goal, "right twice in a row on different numbers", and, once the
 * numbers on screen are answered, a button for the next set (ADR-0024,
 * amended 2026-12-07).
 *
 * The button is an ordinary one. Lime is kept for the page's one way
 * forward, "Next question"; asking for another is staying put.
 */
export function AnotherOne({ streak, answered, onAnother }: Props) {
  const met = streak >= STREAK_GOAL
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      {/* <output> is read out when its text changes, so a screen reader
          hears the count move after an answer. */}
      <output className="text-sm text-muted">
        {met ? (
          <>
            Right twice in a row on different numbers
            <span aria-hidden="true"> ✓</span>
            <span className="sr-only">: done</span>
          </>
        ) : (
          `Goal: right twice in a row on different numbers · ${streak} of ${STREAK_GOAL}`
        )}
      </output>
      {answered && (
        <button type="button" onClick={onAnother} className={SECONDARY_BUTTON}>
          Another one
        </button>
      )}
    </div>
  )
}
