// "Another one" lets a learner answer one practice item several times in a
// day. These tests pin what those extra answers can and can't change
// (ADR-0024, amended 2026-12-07): they are practice, so they must never
// reach Learned, Mastered or the review schedule, and they follow the rules
// a second try on the same day already followed.
import { describe, expect, it } from 'vitest'
import {
  type Attempt,
  type ItemsOf,
  openFollowUps,
} from '../followups/followUps.ts'
import { itemKey, itemStates } from '../progress/itemStates.ts'
import { type GradedEvent, progressOf, stateOf } from '../progress/progress.ts'
import { usualTimes } from '../reviews/answerTime.ts'
import { fakeTopic } from '../test/fakeContent.tsx'
import { answerMarks, streakOf } from './streak.ts'

const TOPIC = fakeTopic({ id: 'py.programs-and-print', prerequisites: [] })
const ITEM = 'estimate-cost-sets'
const OTHER = 'estimate-other'
// Two questions on one skill, as every calculation skill has (ADR-0024).
const itemsOf: ItemsOf = (topicId) =>
  topicId === TOPIC.id
    ? {
        [ITEM]: { skills: ['monthly-cost'], type: 'estimate' },
        [OTHER]: { skills: ['monthly-cost'], type: 'estimate' },
      }
    : undefined

let lastId = 0

/** A practice answer to the item at `time` on `day`, on a set of numbers. */
function answered(
  correct: boolean,
  variant: string | null,
  time: string,
  day = '2026-12-07',
  item = ITEM,
): Attempt {
  return {
    id: `answer-${++lastId}`,
    type: 'answer',
    topic_id: TOPIC.id,
    item_id: item,
    correct,
    context: 'practice',
    occurred_at: `${day}T${time}:00.000Z`,
    local_day: day,
    duration_ms: 40_000,
    ...(variant ? { variant } : {}),
  }
}

/** The three proof checks passed, a week before the practice below. */
const PROVED: GradedEvent[] = [
  { type: 'code_check', item_id: TOPIC.prove.build ?? '' },
  { type: 'code_check', item_id: TOPIC.prove.debug ?? '' },
  { type: 'explain_submit', item_id: null },
].map((event) => ({
  ...event,
  type: event.type as GradedEvent['type'],
  topic_id: TOPIC.id,
  correct: true,
  occurred_at: '2026-11-30T09:00:00.000Z',
}))

// Right, right on other numbers, right again, then a miss: a learner
// pressing "Another one" three times.
const SPREE = [
  answered(true, null, '10:00'),
  answered(true, 'b', '10:02'),
  answered(true, 'c', '10:04'),
  answered(false, null, '10:06'),
]

describe('what "Another one" answers can change', () => {
  it('never makes a topic Learned: only the proofs do', () => {
    const progress = progressOf([TOPIC], SPREE)
    expect(progress.get(TOPIC.id)?.learnedAt).toBeNull()
    expect(progress.get(TOPIC.id)?.card).toBeNull()
    expect(stateOf(TOPIC, progress, '2026-12-07T23:00:00.000Z')).toBe(
      'in-progress',
    )
  })

  it("leaves a Learned topic's review card exactly as it was", () => {
    const without = progressOf([TOPIC], PROVED).get(TOPIC.id)
    const withSpree = progressOf([TOPIC], [...PROVED, ...SPREE]).get(TOPIC.id)
    expect(without?.card).not.toBeNull()
    expect(withSpree?.card).toEqual(without?.card)
    expect(withSpree?.reviews).toEqual(without?.reviews)
    expect(withSpree?.learnedAt).toBe(without?.learnedAt)
    expect(withSpree?.credits).toEqual(without?.credits)
  })

  it('leaves "done" meaning one right answer, for good', () => {
    const key = itemKey(TOPIC.id, ITEM)
    expect(itemStates(SPREE.slice(0, 1)).get(key)).toBe('done')
    // The miss at the end doesn't undo it, and nor does the goal's state.
    expect(itemStates(SPREE).get(key)).toBe('done')
    expect(itemStates([answered(false, 'b', '10:00')]).get(key)).toBe('tried')
  })

  it('reads the goal from the same answers, each with its numbers', () => {
    const key = itemKey(TOPIC.id, ITEM)
    expect(streakOf(answerMarks(SPREE.slice(0, 1)).get(key) ?? [])).toBe(1)
    expect(streakOf(answerMarks(SPREE.slice(0, 2)).get(key) ?? [])).toBe(2)
  })
})

describe('several answers to one item on one day, and mistakes coming back', () => {
  it('a right answer on other numbers the same day does not close a miss', () => {
    // The explanation was just read, so the right answer proves little: the
    // skill still comes back tomorrow, as after any second try (ADR-0011).
    const open = openFollowUps(
      [answered(false, null, '10:00'), answered(true, 'b', '10:02')],
      itemsOf,
    )
    expect(open).toHaveLength(1)
    expect(open[0]).toMatchObject({
      skillId: 'monthly-cost',
      missedOn: '2026-12-07',
      due: '2026-12-08',
      correctOn: [],
    })
  })

  it('a miss on "Another one" is a miss, even after a right answer', () => {
    const open = openFollowUps(
      [answered(true, null, '10:00'), answered(false, 'b', '10:02')],
      itemsOf,
    )
    expect(open.map((followUp) => followUp.due)).toEqual(['2026-12-08'])
  })

  it('pressing it again on later days can not relearn the missed item by itself', () => {
    // Relearning wants a right answer on a different question (ADR-0011),
    // and a variant is the same question: the item's id is unchanged.
    const open = openFollowUps(
      [
        answered(false, null, '10:00'),
        answered(true, 'b', '10:00', '2026-12-08'),
        answered(true, 'c', '10:02', '2026-12-08'),
      ],
      itemsOf,
    )
    expect(open[0]).toMatchObject({ correctOn: [], due: '2026-12-08' })
  })

  it('many right answers in a day are still one day of relearning', () => {
    const open = openFollowUps(
      [
        answered(false, null, '10:00', '2026-12-07', OTHER),
        answered(true, null, '10:00', '2026-12-08'),
        answered(true, 'b', '10:02', '2026-12-08'),
        answered(true, 'c', '10:04', '2026-12-08'),
      ],
      itemsOf,
    )
    expect(open[0]).toMatchObject({
      correctOn: ['2026-12-08'],
      due: '2026-12-11',
    })
  })
})

describe('several answers to one item, and the usual answer time', () => {
  it('each timed right answer counts once, as any practice answer does', () => {
    // Ten timed right answers make a kind's usual time (answerTime.ts).
    // Ten on one item count like ten on ten: each is a sum really done,
    // on numbers the learner hadn't just seen.
    const ten = Array.from({ length: 10 }, (_, index) =>
      answered(true, index % 2 ? 'b' : null, `11:${10 + index}`),
    )
    expect(usualTimes(ten.slice(0, 9), itemsOf).get('estimate')).toBeUndefined()
    expect(usualTimes(ten, itemsOf).get('estimate')).toBe(40_000)
  })
})
