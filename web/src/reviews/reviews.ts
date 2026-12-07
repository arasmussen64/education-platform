// Review sessions (ADR-0009, v1 spec F11): which topics are due, which
// items to ask, and how a session is rated.
import { STAGES } from '../content/stages.ts'
import type { Topic, TopicContent } from '../content/types.ts'
import { dayOf } from '../days.ts'
import type { Attempt } from '../followups/followUps.ts'
import { lastAttempted } from '../followups/followUps.ts'
import type { TopicProgress } from '../progress/progress.ts'
import {
  type Card,
  daysBetween,
  type Rating,
  retrievabilityAt,
} from './fsrs.ts'

/**
 * At most this many topic reviews a day (ADR-0009): a calendar day in the
 * learner's own time zone, not a page load.
 */
export const DAILY_REVIEW_LIMIT = 20
/** A review session asks this many items from the topic's review pool. */
export const ITEMS_PER_REVIEW = 2
/**
 * A review asks one of the topic's review labs only when the gap it checks
 * is at least this many days (ADR-0009, amended 2026-11-16): a hands-on
 * skill is worth checking by hand once it has had time to fade, and the
 * first, short gaps are for quick questions.
 */
export const REVIEW_LAB_MIN_DAYS = 14
/** And at most once in this many reviews of the topic. */
export const REVIEWS_PER_LAB = 3

export type DueReview = {
  topic: Topic
  card: Card
  /** The chance the topic is still remembered, 0 to 1. */
  retrievability: number
}

/**
 * The topics whose review is due at `now`, most forgotten first, up to the
 * daily limit. `topics` are the ones that can be opened, in track order;
 * checkpoints never have cards.
 */
export function dueReviews(
  topics: Topic[],
  progress: Map<string, TopicProgress>,
  now: string,
  limit = DAILY_REVIEW_LIMIT,
): DueReview[] {
  const due: DueReview[] = []
  for (const topic of topics) {
    if (topic.kind !== 'topic') continue
    const card = progress.get(topic.id)?.card
    if (!card || card.due > now) continue
    due.push({ topic, card, retrievability: retrievabilityAt(card, now) })
  }
  return due.sort((a, b) => a.retrievability - b.retrievability).slice(0, limit)
}

/**
 * How many topic reviews are left for the day `now` falls on: the daily
 * limit, less the review sessions already finished that day (ADR-0009,
 * amended 2026-11-11). Without this, every reload of the Today page would
 * offer another full set. Pass the result to dueReviews as its limit.
 */
export function reviewsLeftToday(
  attempts: Attempt[],
  now: string,
  limit = DAILY_REVIEW_LIMIT,
): number {
  const today = dayOf(now)
  const done = attempts.filter(
    (attempt) => attempt.type === 'review' && dayOf(attempt) === today,
  ).length
  return Math.max(0, limit - done)
}

/**
 * The predicted chance of still remembering a Learned topic, as a whole
 * percentage, for the map (roadmap: "the living map"). 100 right after a
 * review, drifting down until the next one is due at the 90% target.
 */
export function memoryPercent(card: Card, now: string): number {
  return Math.round(100 * retrievabilityAt(card, now))
}

/** Whether an item asks for code or a prediction, rather than a choice. */
function isCodeOrPredict(content: TopicContent, itemId: string): boolean {
  const type = content.recall[itemId]?.type
  if (type === 'predict_output' || type === 'predict_shell') return true
  // An estimate's number is worked out, not picked (ADR-0024), and a typed
  // answer is recalled, not recognised (ADR-0027).
  if (type === 'parsons' || type === 'estimate' || type === 'typed') return true
  const exercise = content.exercises[itemId]
  return exercise !== undefined && exercise.stage !== 'worked_example'
}

/** The review pool's items that can be asked: they exist, and aren't worked examples. */
function askablePool(content: TopicContent): string[] {
  return content.topic.review_pool.filter((id) => {
    const exercise = content.exercises[id]
    if (exercise) return STAGES[exercise.stage].followUp
    return content.recall[id] !== undefined
  })
}

/** The topic's review labs that can be asked: labs that exist, not worked examples. */
export function reviewLabsOf(content: TopicContent): string[] {
  return (content.topic.review_labs ?? []).filter((id) => {
    const exercise = content.exercises[id]
    return exercise?.runtime === 'lab' && exercise.stage !== 'worked_example'
  })
}

/**
 * The review lab this session asks in place of a quick question, or null
 * (ADR-0009, amended 2026-11-16). One is asked when the topic has review
 * labs, the gap since its last review was meant to be at least
 * REVIEW_LAB_MIN_DAYS, and no review lab was done in its last two reviews.
 * A lab put off with "Do the lab another time" left no result, so it comes
 * back at the next review that can ask one. Of several, the one done
 * longest ago (or never) is asked.
 */
export function labForReview(
  content: TopicContent,
  card: Card | null,
  attempts: Attempt[],
): string | null {
  const labs = reviewLabsOf(content)
  if (labs.length === 0 || !card) return null
  if (daysBetween(card.lastReview, card.due) < REVIEW_LAB_MIN_DAYS) return null
  const topicId = content.topic.id
  const labDone = attempts
    .filter(
      (attempt) =>
        attempt.topic_id === topicId &&
        attempt.type === 'code_check' &&
        attempt.context === 'review' &&
        labs.includes(attempt.item_id),
    )
    .map((attempt) => attempt.occurred_at)
    .sort()
    .at(-1)
  if (labDone !== undefined) {
    // The review that asked it is saved after the lab, so it counts here.
    const since = attempts.filter(
      (attempt) =>
        attempt.topic_id === topicId &&
        attempt.type === 'review' &&
        attempt.occurred_at > labDone,
    ).length
    if (since < REVIEWS_PER_LAB) return null
  }
  const last = lastAttempted(attempts, topicId)
  return (
    labs.toSorted(
      (a, b) =>
        (last.get(a) ?? '').localeCompare(last.get(b) ?? '') ||
        a.localeCompare(b),
    )[0] ?? null
  )
}

/** The skills an item tests (ADR-0011); none for an item that names none. */
function skillsOf(content: TopicContent, itemId: string): string[] {
  return (content.recall[itemId] ?? content.exercises[itemId])?.skills ?? []
}

/**
 * The review pool, the item whose skill has waited longest first. A skill
 * was last asked when any item that tests it was; an item is as stale as
 * its stalest skill. Between items equally stale, the one answered longest
 * ago comes first, so a session doesn't repeat the previous one's items
 * while the pool has others.
 *
 * Why by skill: a long topic has five or six skills and a pool of twenty
 * items, and a session asks two. By item age alone, two sessions running
 * could both ask about the same skill and leave another unasked for months
 * (ADR-0009, amended 2026-12-07).
 */
function poolByStaleness(content: TopicContent, attempts: Attempt[]): string[] {
  const pool = askablePool(content)
  const last = lastAttempted(attempts, content.topic.id)
  const asked = (id: string) => last.get(id) ?? ''
  const skillAsked = new Map<string, string>()
  for (const id of pool) {
    for (const skill of skillsOf(content, id)) {
      const before = skillAsked.get(skill) ?? ''
      if (asked(id) >= before) skillAsked.set(skill, asked(id))
    }
  }
  const stalest = (id: string) => {
    const times = skillsOf(content, id).map(
      (skill) => skillAsked.get(skill) ?? '',
    )
    // ISO times sort as text; an item that names no skill counts by itself.
    return times.length > 0 ? times.sort()[0]! : asked(id)
  }
  return pool.sort(
    (a, b) =>
      stalest(a).localeCompare(stalest(b)) ||
      asked(a).localeCompare(asked(b)) ||
      a.localeCompare(b),
  )
}

/**
 * The items for a review session: two from the topic's review pool, at
 * least one of them code or predict-the-output (ADR-0009). The skills that
 * have waited longest are asked first, and a session's items test
 * different skills where the pool allows (poolByStaleness, above). Items
 * in `keep` (answered on an earlier visit) stay in the session, first.
 */
export function chooseReviewItems(
  content: TopicContent,
  attempts: Attempt[],
  count = ITEMS_PER_REVIEW,
  keep: string[] = [],
): string[] {
  const byStaleness = poolByStaleness(content, attempts)
  const chosen = [...keep]
  const free = (id: string) => !chosen.includes(id)
  /** Whether an item tests a skill this session isn't asking about yet. */
  const addsSkill = (id: string) => {
    const covered = new Set(chosen.flatMap((each) => skillsOf(content, each)))
    return skillsOf(content, id).some((skill) => !covered.has(skill))
  }
  /** The stalest free item, one that adds a skill if any does. */
  const next = (fits: (id: string) => boolean = () => true) => {
    const candidates = byStaleness.filter((id) => free(id) && fits(id))
    return candidates.find(addsSkill) ?? candidates[0]
  }
  if (!chosen.some((id) => isCodeOrPredict(content, id))) {
    const codeFirst = next((id) => isCodeOrPredict(content, id))
    if (codeFirst && chosen.length < count) chosen.push(codeFirst)
  }
  while (chosen.length < count) {
    const id = next()
    if (!id) break
    chosen.push(id)
  }
  return chosen
}

/**
 * The first answer to each review item given in the review context since
 * the card fell due, oldest first, as item ID → correct. A session left
 * half-way (to re-read the lesson, say) saved no rating, so these answers
 * carry into the next session and still rate the card (ADR-0009, amended
 * 2026-11-11). The Today page's mistakes-to-revisit questions are saved in
 * the review context too, so an answer to one of those counts as well when
 * the item is in the review pool. Answers from practice don't count, nor
 * do older answers saved without a context.
 */
export function earlierAnswers(
  content: TopicContent,
  card: Card,
  attempts: Attempt[],
): Map<string, boolean> {
  // A review lab answered in a session left half-way counts too.
  const pool = new Set([...askablePool(content), ...reviewLabsOf(content)])
  const answers = new Map<string, boolean>()
  const since = attempts
    .filter(
      (attempt) =>
        attempt.topic_id === content.topic.id &&
        attempt.context === 'review' &&
        attempt.type !== 'review' &&
        pool.has(attempt.item_id) &&
        attempt.occurred_at >= card.due,
    )
    .sort((a, b) => a.occurred_at.localeCompare(b.occurred_at))
  for (const attempt of since) {
    // Only the first attempt at each item counts, as within a session.
    if (!answers.has(attempt.item_id)) {
      answers.set(attempt.item_id, attempt.correct)
    }
  }
  return answers
}

/** A review session as it starts: its items, and any already answered. */
export type ReviewPlan = {
  items: string[]
  /** The first answers given on an earlier visit, item ID → correct. */
  answered: Map<string, boolean>
  /**
   * The review lab among the items that the learner may put off, or null:
   * one asked now, not one answered on an earlier visit.
   */
  lab: string | null
  /** The items if the lab is put off: the same, with a question in its place. */
  withoutLab: string[]
}

/**
 * Which earlier answers a session keeps: the first ones, up to the
 * session's size, but always with a code or predict-the-output item among
 * them or room left for one (ADR-0009). Without this, two quick checks
 * answered earlier could rate a session on their own.
 */
function carriedAnswers(
  content: TopicContent,
  earlier: [string, boolean][],
  count: number,
): [string, boolean][] {
  const isCode = ([id]: [string, boolean]) => isCodeOrPredict(content, id)
  const first = earlier.slice(0, count)
  const poolHasCode = askablePool(content).some((id) =>
    isCodeOrPredict(content, id),
  )
  if (!poolHasCode || first.some(isCode)) return first
  // None of the first answers is code or a prediction. Keep one place for
  // one: a code or prediction answered later, if there is one (asking it
  // again would only test its explanation), or else one asked now.
  const laterCode = earlier.find(isCode)
  return [...first.slice(0, count - 1), ...(laterCode ? [laterCode] : [])]
}

/**
 * A topic's review session, picking up where an unfinished one stopped:
 * the items answered since the card fell due stay in it with their first
 * answers (up to the session's size, keeping room for a code or predict
 * item), and the rest are chosen as usual. When the earlier answers
 * already fill the session, it is complete as soon as it starts.
 */
export function planReview(
  content: TopicContent,
  card: Card | null,
  attempts: Attempt[],
  count = ITEMS_PER_REVIEW,
): ReviewPlan {
  const earlier = card ? [...earlierAnswers(content, card, attempts)] : []
  const answered = new Map(carriedAnswers(content, earlier, count))
  const kept = [...answered.keys()]
  const lab = labForReview(content, card, attempts)
  const asksLab = lab !== null && !answered.has(lab) && kept.length < count
  if (!asksLab) {
    const items = chooseReviewItems(content, attempts, count, kept)
    return { items, answered, lab: null, withoutLab: items }
  }
  const items = chooseReviewItems(content, attempts, count, [...kept, lab])
  const withoutLab = chooseReviewItems(
    content,
    attempts,
    count,
    items.filter((id) => id !== lab),
  )
  return { items, answered, lab, withoutLab }
}

/**
 * How a session is rated from its items' first attempts (ADR-0009): all
 * correct is Good, some correct is Hard, none is Again.
 */
export function ratingOf(results: boolean[]): Rating {
  const correct = results.filter(Boolean).length
  if (correct === results.length && results.length > 0) return 'good'
  return correct > 0 ? 'hard' : 'again'
}

/** "tomorrow", "in 3 days", or "in about 2 months". */
export function describeGap(from: string, to: string): string {
  const days = Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000)
  if (days <= 1) return 'tomorrow'
  if (days < 45) return `in ${days} days`
  const months = Math.round(days / 30)
  return `in about ${months} month${months === 1 ? '' : 's'}`
}
