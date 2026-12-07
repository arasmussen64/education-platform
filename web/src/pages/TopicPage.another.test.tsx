// "Another one" on a topic page: in the practice (one question at a time,
// and the whole list) and in a lesson's own question, with the learner's
// saved answers behind the goal (ADR-0024, amended 2026-12-07).
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../auth/AuthProvider.tsx'
import { PRIMARY_BUTTON } from '../components/styles.ts'
import { estimateAtTurn, turnOnDay } from '../content/estimates.ts'
import { EventLogContext } from '../events/eventLogContext.ts'
import type { Attempt } from '../followups/followUps.ts'
import { fakeAuth, fakeUser } from '../test/fakeAuth.ts'
import {
  ESTIMATE_WITH_VARIANTS as SETS,
  fakeContent,
  fakeTopic,
} from '../test/fakeContent.tsx'
import { recordingEventLog } from '../test/fakeEvents.ts'
import { setFakeRunner } from '../test/mockPython.ts'
import { TopicView } from './TopicPage.tsx'

vi.mock('../python/runner.ts', () =>
  import('../test/mockPython.ts').then((module) => module.mockRunnerModule()),
)
vi.mock(
  '../components/CodeEditor.tsx',
  () => import('../test/FakeCodeEditor.tsx'),
)
vi.mock('../checkpoints/stepsOpened.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../checkpoints/stepsOpened.ts')>()),
  fetchStepsOpened: vi.fn(async () => []),
}))

const TODAY = '2026-12-07'
const TOPIC = fakeTopic({
  prerequisites: [],
  // The estimate with three sets of numbers, then a multiple-choice question.
  practice: [SETS.id, 'mcq-print'],
})
/** The set of numbers on screen after `presses` of "Another one". */
const asked = (presses: number) =>
  estimateAtTurn(SETS, turnOnDay(SETS, TODAY) + presses)

/** A saved practice answer to the estimate, yesterday. */
function saved(correct: boolean, variant: string | null): Attempt {
  return {
    id: `saved-${variant}-${correct}`,
    type: 'answer',
    topic_id: TOPIC.id,
    item_id: SETS.id,
    correct,
    context: 'practice',
    occurred_at: '2026-12-06T09:00:00.000Z',
    ...(variant ? { variant } : {}),
  }
}

function renderPractice(attempts: Attempt[] = []) {
  window.history.replaceState(null, '', '#practice')
  const base = fakeContent(TOPIC)
  const content = { ...base, recall: { ...base.recall, [SETS.id]: SETS } }
  const { log, events } = recordingEventLog()
  render(
    <AuthProvider auth={fakeAuth(fakeUser())}>
      <EventLogContext value={log}>
        <MemoryRouter>
          <TopicView
            topic={TOPIC}
            content={content}
            loadAttempts={() => Promise.resolve(attempts)}
          />
        </MemoryRouter>
      </EventLogContext>
    </AuthProvider>,
  )
  return { events }
}

const practice = () => screen.getByRole('region', { name: 'Practice' })
const anotherOne = () =>
  within(practice()).queryByRole('button', { name: 'Another one' })
const goal = () =>
  within(practice()).getByText(/twice in a row on different numbers/)

async function answerSet(presses: number) {
  await userEvent.type(
    within(practice()).getByRole('textbox', { name: 'Your answer' }),
    String(asked(presses).item.answer),
  )
  // The estimate is the first item, so its buttons are the first.
  await userEvent.click(
    within(practice()).getAllByRole('button', { name: 'Fairly sure' })[0]!,
  )
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(`${TODAY}T12:00:00`) })
  setFakeRunner()
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  localStorage.clear()
})

describe('"Another one" in the practice, one question at a time', () => {
  it('sits beside "Next question", which stays the one lime button', async () => {
    renderPractice()
    await within(practice()).findByText('Question 1 of 2')
    expect(anotherOne()).toBeNull()
    expect(goal()).toHaveTextContent('0 of 2')
    await answerSet(0)

    const next = within(practice()).getByRole('button', {
      name: /Next question/,
    })
    expect(next).toHaveClass(...PRIMARY_BUTTON.split(' '))
    expect(anotherOne()).not.toHaveClass('bg-forward')
    // The button comes before the way on, so a keyboard meets it first.
    expect(
      anotherOne()!.compareDocumentPosition(next) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  it('stays on the item with other numbers, and the way on is still there', async () => {
    renderPractice()
    await within(practice()).findByText('Question 1 of 2')
    await answerSet(0)
    await userEvent.click(anotherOne()!)

    expect(within(practice()).getByText('Question 1 of 2')).toBeInTheDocument()
    expect(
      within(practice()).getByText(asked(1).item.prompt),
    ).toBeInTheDocument()
    expect(
      within(practice()).getByRole('heading', { name: 'Work it out' }),
    ).toHaveFocus()
    // Nobody is held: the item was answered, so "Next question" stays.
    expect(
      within(practice()).getByRole('button', { name: /Next question/ }),
    ).toBeInTheDocument()
  })

  it("reads the goal from the learner's saved answers", async () => {
    // Yesterday: right on the numbers that aren't today's first.
    renderPractice([saved(true, asked(1).variant)])
    // Done already, so the part opens at its next item; go back to it.
    await within(practice()).findByText('Question 2 of 2')
    await userEvent.click(
      within(
        screen.getByRole('list', { name: 'Questions in this part' }),
      ).getAllByRole('link')[0]!,
    )
    await userEvent.click(
      within(practice()).getByRole('button', { name: 'Show it again' }),
    )
    expect(goal()).toHaveTextContent('1 of 2')
    await answerSet(0)
    expect(goal()).toHaveTextContent('done')
  })

  it('one right answer still makes the item Done, as before', async () => {
    renderPractice([saved(true, null)])
    // One right answer, not two in a row: the part still opens past it.
    expect(
      await within(practice()).findByText('Question 2 of 2'),
    ).toBeInTheDocument()
  })
})

describe('"Another one" with every question showing', () => {
  it('is under the estimate only, after its answer', async () => {
    localStorage.setItem('practice:show-all', 'yes')
    renderPractice()
    await within(practice()).findByRole('heading', { name: 'Work it out' })
    expect(anotherOne()).toBeNull()
    await answerSet(0)
    expect(
      within(practice()).getAllByRole('button', { name: 'Another one' }),
    ).toHaveLength(1)

    // The multiple-choice question below has one set of answers: no button.
    await userEvent.click(within(practice()).getByRole('radio', { name: 'Hi' }))
    await userEvent.click(
      within(practice()).getByRole('button', { name: 'Fairly sure' }),
    )
    expect(within(practice()).getAllByText(/Correct!/)).toHaveLength(2)
    expect(
      within(practice()).getAllByRole('button', { name: 'Another one' }),
    ).toHaveLength(1)
  })
})
