import { createContext } from 'react'
import type { AnswerMark } from './streak.ts'

/**
 * The signed-in learner's saved answers to each question, by itemKey, for
 * the "right twice in a row" goal. A topic page provides it; a question
 * card anywhere inside reads it, in the lesson or the practice, without
 * every component between having to pass it down (that's what a React
 * "context" is for). Null when there's nothing saved to go on: a signed-out
 * visitor, or progress that hasn't loaded yet.
 */
export const SavedAnswersContext = createContext<Map<
  string,
  AnswerMark[]
> | null>(null)
