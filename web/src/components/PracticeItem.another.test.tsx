// "Another one", and "right twice in a row on different numbers", under an
// estimate that has more than one set of numbers (ADR-0024, amended
// 2026-12-07).
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SavedAnswersContext } from '../anotherone/savedAnswers.ts'
import type { AnswerMark } from '../anotherone/streak.ts'
import { AuthProvider } from '../auth/AuthProvider.tsx'
import { estimateAtTurn, turnOnDay } from '../content/estimates.ts'
import type { EstimateItem } from '../content/types.ts'
import { EventLogContext } from '../events/eventLogContext.ts'
import type { EventContext } from '../events/types.ts'
import { itemKey } from '../progress/itemStates.ts'
import { fakeAuth } from '../test/fakeAuth.ts'
import {
  ESTIMATE,
  ESTIMATE_WITH_VARIANTS as SETS,
  fakeContent,
} from '../test/fakeContent.tsx'
import { recordingEventLog } from '../test/fakeEvents.ts'
import { PracticeItem } from './PracticeItem.tsx'
import { PRIMARY_BUTTON } from './styles.ts'

// The numbers an estimate opens with depend on the day, so the day is fixed.
const TODAY = '2026-12-07'
/** The set of numbers on screen after `presses` of "Another one". */
const asked = (presses: number) =>
  estimateAtTurn(SETS, turnOnDay(SETS, TODAY) + presses)

function renderItem({
  item = SETS,
  context = 'practice',
  another = true,
  saved,
}: {
  item?: EstimateItem
  context?: Extract<EventContext, 'practice' | 'prove' | 'review' | 'placement'>
  another?: boolean
  /** The learner's saved answers to the item, from before this visit. */
  saved?: AnswerMark[]
} = {}) {
  const base = fakeContent()
  const content = { ...base, recall: { ...base.recall, [item.id]: item } }
  const { log, events } = recordingEventLog()
  const savedAnswers = saved
    ? new Map([[itemKey(content.topic.id, item.id), saved]])
    : null
  render(
    <AuthProvider auth={fakeAuth(null)}>
      <EventLogContext value={log}>
        <SavedAnswersContext value={savedAnswers}>
          <MemoryRouter>
            <PracticeItem
              itemId={item.id}
              content={content}
              context={context}
              another={another}
            />
          </MemoryRouter>
        </SavedAnswersContext>
      </EventLogContext>
    </AuthProvider>,
  )
  return { events }
}

const box = () => screen.getByRole('textbox', { name: 'Your answer' })
const anotherOne = () => screen.queryByRole('button', { name: 'Another one' })
const goal = () => screen.queryByText(/twice in a row on different numbers/)

/** Types a number and checks it. */
async function answer(number: number) {
  await userEvent.type(box(), String(number))
  await userEvent.click(screen.getByRole('button', { name: 'Fairly sure' }))
}

/** Answers the numbers on screen after `presses`, rightly or not. */
async function answerSet(presses: number, right = true) {
  await answer(right ? asked(presses).item.answer : 1)
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(`${TODAY}T12:00:00`) })
})
afterEach(() => {
  vi.useRealTimers()
})

describe('"Another one"', () => {
  it('is offered only once the numbers on screen are answered', async () => {
    renderItem()
    expect(anotherOne()).toBeNull()
    await answerSet(0)
    expect(anotherOne()).toBeInTheDocument()
  })

  it('is offered after a wrong answer too', async () => {
    renderItem()
    await answerSet(0, false)
    expect(screen.getByText(/Not quite/)).toBeInTheDocument()
    expect(anotherOne()).toBeInTheDocument()
  })

  it('asks the next set of numbers, fresh', async () => {
    renderItem()
    await answerSet(0)
    await userEvent.click(anotherOne()!)

    // Other numbers, an empty box, and "how sure are you?" asked again.
    const next = asked(1)
    expect(next.variant).not.toBe(asked(0).variant)
    expect(screen.getByText(next.item.prompt)).toBeInTheDocument()
    expect(screen.queryByText(asked(0).item.prompt)).toBeNull()
    expect(box()).toHaveValue('')
    expect(box()).toBeEnabled()
    expect(screen.queryByText(/Correct!/)).toBeNull()
    expect(
      screen.getByRole('button', { name: 'Fairly sure' }),
    ).toBeInTheDocument()
    // And no button again until these numbers are answered.
    expect(anotherOne()).toBeNull()
  })

  it('goes round every set in turn, never the same one twice running', async () => {
    renderItem()
    const seen: string[] = []
    for (let presses = 0; presses < 4; presses += 1) {
      const { item } = asked(presses)
      expect(screen.getByText(item.prompt)).toBeInTheDocument()
      seen.push(item.prompt)
      await answerSet(presses)
      await userEvent.click(anotherOne()!)
    }
    // Three sets: all three, then the first again.
    expect(new Set(seen.slice(0, 3)).size).toBe(3)
    expect(seen[3]).toBe(seen[0])
    seen.forEach((prompt, index) => {
      if (index > 0) expect(prompt).not.toBe(seen[index - 1])
    })
  })

  it('moves keyboard focus to the fresh question, and says the numbers changed', async () => {
    renderItem()
    const heading = screen.getByRole('heading', { name: 'Work it out' })
    expect(heading).not.toHaveAccessibleDescription()
    await answerSet(0)
    await userEvent.click(anotherOne()!)
    expect(heading).toHaveFocus()
    // Read out with the heading when focus lands on it.
    expect(heading).toHaveAccessibleDescription(
      'The same question with different numbers.',
    )
  })

  it('is an ordinary button: lime is for the way forward', async () => {
    renderItem()
    await answerSet(0)
    for (const name of PRIMARY_BUTTON.split(' ')) {
      if (name.includes('forward')) expect(anotherOne()).not.toHaveClass(name)
    }
  })

  it('saves each answer as an ordinary answer, with the numbers it was on', async () => {
    const { events } = renderItem()
    await answerSet(0)
    await userEvent.click(anotherOne()!)
    await answerSet(1, false)
    // Pressing the button saves nothing: two answers, two events.
    expect(events).toHaveLength(2)
    const variantOf = (presses: number) => {
      const { variant } = asked(presses)
      return variant ? { variant } : {}
    }
    expect(events[0]).toMatchObject({
      type: 'answer',
      item_id: SETS.id,
      item_rev: SETS.rev,
      context: 'practice',
      correct: true,
      data: {
        number: asked(0).item.answer,
        confidence: 'fair',
        ...variantOf(0),
      },
    })
    expect(events[1]).toMatchObject({
      type: 'answer',
      item_id: SETS.id,
      context: 'practice',
      correct: false,
      data: { number: 1, ...variantOf(1) },
    })
    // The item's own numbers save no variant; a variant saves its id.
    const saved = events.map((event) => event.data?.variant ?? null)
    expect(saved).toEqual([asked(0).variant, asked(1).variant])
  })

  it('times the fresh question from the press, not from the last answer', async () => {
    const { events } = renderItem()
    await answerSet(0)
    // Two minutes reading the explanation, then another, answered in 30 s.
    vi.setSystemTime(Date.now() + 120_000)
    await userEvent.click(anotherOne()!)
    vi.setSystemTime(Date.now() + 30_000)
    await answerSet(1)
    expect(events[1]?.duration_ms).toBe(30_000)
  })
})

describe('where "Another one" is not offered', () => {
  it('not for a question with one set of numbers', async () => {
    renderItem({ item: ESTIMATE })
    expect(goal()).toBeNull()
    await answer(ESTIMATE.answer)
    expect(screen.getByText(/Correct!/)).toBeInTheDocument()
    expect(anotherOne()).toBeNull()
    expect(goal()).toBeNull()
  })

  it.each(['prove', 'review'] as const)(
    'not in a %s, which measures: one question, one answer',
    async (context) => {
      // Even if a page asked for it by mistake.
      renderItem({ context, another: true })
      expect(goal()).toBeNull()
      await answerSet(0)
      expect(screen.getByText(/Correct!/)).toBeInTheDocument()
      expect(anotherOne()).toBeNull()
      expect(goal()).toBeNull()
    },
  )

  it('not in the placement test', async () => {
    renderItem({ context: 'placement', another: true })
    await userEvent.type(box(), String(asked(0).item.answer))
    await userEvent.click(screen.getByRole('button', { name: 'Check' }))
    expect(anotherOne()).toBeNull()
    expect(goal()).toBeNull()
  })

  it("not where the page hasn't turned it on", async () => {
    renderItem({ another: false })
    await answerSet(0)
    expect(anotherOne()).toBeNull()
    expect(goal()).toBeNull()
  })
})

describe('right twice in a row on different numbers', () => {
  it('counts from 0 to done as the answers come in', async () => {
    renderItem()
    expect(goal()).toHaveTextContent('0 of 2')
    await answerSet(0)
    expect(goal()).toHaveTextContent('1 of 2')
    await userEvent.click(anotherOne()!)
    expect(goal()).toHaveTextContent('1 of 2')
    await answerSet(1)
    expect(goal()).toHaveTextContent(
      'Right twice in a row on different numbers ✓: done',
    )
    expect(goal()).not.toHaveTextContent('of 2')
    // Still there for more practice.
    expect(anotherOne()).toBeInTheDocument()
  })

  it('starts over after a wrong answer', async () => {
    renderItem()
    await answerSet(0)
    await userEvent.click(anotherOne()!)
    await answerSet(1, false)
    expect(goal()).toHaveTextContent('0 of 2')
    await userEvent.click(anotherOne()!)
    await answerSet(2)
    expect(goal()).toHaveTextContent('1 of 2')
  })

  it('is announced when it changes', () => {
    renderItem()
    // An <output> has the "status" role, which screen readers read out.
    expect(goal()).toHaveRole('status')
  })

  it('carries on from the answers saved on earlier visits', async () => {
    // Yesterday: right, on other numbers than the ones on screen today.
    const yesterday = asked(1).variant
    renderItem({
      saved: [
        { correct: true, variant: yesterday, at: '2026-12-06T09:00:00.000Z' },
      ],
    })
    expect(goal()).toHaveTextContent('1 of 2')
    await answerSet(0)
    expect(goal()).toHaveTextContent('done')
  })

  it("doesn't count yesterday's numbers again when today's are the same", async () => {
    renderItem({
      saved: [
        {
          correct: true,
          variant: asked(0).variant,
          at: '2026-12-06T09:00:00.000Z',
        },
      ],
    })
    await answerSet(0)
    expect(goal()).toHaveTextContent('1 of 2')
  })
})
