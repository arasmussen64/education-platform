import { isOpen } from '../content/content.ts'
import type { Topic } from '../content/types.ts'
import { STATE_LABELS, type TopicState } from '../progress/progress.ts'

// The small label a topic carries on the map, in the list and in the
// picture alike. A signed-in learner sees the topic's state (Locked,
// Learned, …); everyone else sees whether it can be opened.

/** An icon and a word: a state is never shown by colour alone (F9). */
export type TopicBadge = {
  icon: string
  label: string
  /** Proven and kept (Learned, Mastered, Passed): drawn as a progress fill. */
  done: boolean
}

const DONE_STATES = new Set<TopicState>(['learned', 'mastered', 'passed'])

const AVAILABILITY = {
  ready: { icon: '●', label: 'Ready' },
  draft: { icon: '✎', label: 'Draft' },
  soon: { icon: '○', label: 'Coming soon' },
} as const

function availability(topic: Topic) {
  if (!isOpen(topic)) return AVAILABILITY.soon
  return topic.status === 'draft' ? AVAILABILITY.draft : AVAILABILITY.ready
}

/** `state` is the topic's state for the learner, once it's known (F8). */
export function badgeOf(topic: Topic, state?: TopicState): TopicBadge {
  const shown = state ? STATE_LABELS[state] : availability(topic)
  return { ...shown, done: state !== undefined && DONE_STATES.has(state) }
}
