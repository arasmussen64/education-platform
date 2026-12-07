// "Right twice in a row on different numbers" (ADR-0024, amended
// 2026-12-07). An estimate with variants can be asked again with other
// numbers, so one right answer needn't be the end of it: a learner who gets
// the sum right twice running, on two different sets of numbers, has shown
// it wasn't luck and wasn't the answer they had just read.
//
// Like the rest of progress, nothing is stored. The goal is worked out from
// the answer events, each of which says which numbers it was asked with.
import type { Attempt } from '../followups/followUps.ts'
import { itemKey } from '../progress/itemStates.ts'

/** What the goal needs from one answer to an item. */
export type AnswerMark = {
  correct: boolean
  /** The variant's id, or null for the item's own numbers. */
  variant: string | null
  /** When it was given, in ISO format, UTC. */
  at: string
}

/** How many right answers running, on different numbers, meet the goal. */
export const STREAK_GOAL = 2

/**
 * How far along the goal a learner is, from 0 to STREAK_GOAL, given their
 * answers to one item, oldest first.
 *
 * - A right answer starts a run, or adds to it when its numbers differ from
 *   the right answer before it.
 * - A right answer on the same numbers again adds nothing (the answer was
 *   on the page a moment ago), and takes nothing away.
 * - A wrong answer ends the run: back to 0.
 * - Once met, the goal stays met. It says "you did this", which stays true,
 *   and a learner mustn't lose it by asking for more practice. A later miss
 *   still comes back as a mistake does (ADR-0011).
 */
export function streakOf(marks: AnswerMark[]): number {
  let run = 0
  let last: string | null = null
  for (const mark of marks) {
    if (!mark.correct) {
      run = 0
    } else if (run === 0 || mark.variant !== last) {
      run += 1
      last = mark.variant
    }
    if (run >= STREAK_GOAL) return STREAK_GOAL
  }
  return run
}

/**
 * Every answered question's answers, by itemKey, oldest first. Answers from
 * the placement test are left out, as they are from an item's state: they
 * place a learner, they aren't practice (ADR-0021).
 */
export function answerMarks(attempts: Attempt[]): Map<string, AnswerMark[]> {
  const byItem = new Map<string, AnswerMark[]>()
  const inOrder = attempts
    .filter(({ type, context }) => type === 'answer' && context !== 'placement')
    .toSorted((a, b) => a.occurred_at.localeCompare(b.occurred_at))
  for (const attempt of inOrder) {
    const key = itemKey(attempt.topic_id, attempt.item_id)
    const marks = byItem.get(key) ?? []
    marks.push({
      correct: attempt.correct,
      variant: attempt.variant ?? null,
      at: attempt.occurred_at,
    })
    byItem.set(key, marks)
  }
  return byItem
}

/**
 * The answers that count on a card: the saved ones from before the card
 * opened, then the ones given on it. An answer given on the card is in both
 * lists once it's saved, and a signed-out visitor's is only ever in the
 * second, so the saved list is cut at the moment the card opened.
 */
export function marksOnCard(
  saved: AnswerMark[] | undefined,
  openedAt: string,
  here: AnswerMark[],
): AnswerMark[] {
  return [...(saved ?? []).filter((mark) => mark.at < openedAt), ...here]
}
