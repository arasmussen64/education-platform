// A practice part shows one item at a time (ADR-0025, amended 2026-12-06).
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../auth/AuthProvider.tsx'
import { PRIMARY_BUTTON } from '../components/styles.ts'
import { EventLogContext } from '../events/eventLogContext.ts'
import type { Attempt } from '../followups/followUps.ts'
import { fakeAuth, fakeUser } from '../test/fakeAuth.ts'
import { fakeContent, fakeTopic } from '../test/fakeContent.tsx'
import { recordingEventLog } from '../test/fakeEvents.ts'
import { allPassed, fakeRunner } from '../test/fakePython.ts'
import { setFakeRunner } from '../test/mockPython.ts'
import { TopicView } from './TopicPage.tsx'

vi.mock('../python/runner.ts', () =>
  import('../test/mockPython.ts').then((module) => module.mockRunnerModule()),
)
vi.mock(
  '../components/CodeEditor.tsx',
  () => import('../test/FakeCodeEditor.tsx'),
)
// Whether a checkpoint's steps were opened comes from the server: never.
vi.mock('../checkpoints/stepsOpened.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../checkpoints/stepsOpened.ts')>()),
  fetchStepsOpened: vi.fn(async () => []),
}))

const TOPIC = 'py.values-and-types'
/** The fake topic's practice: an example, two questions, two exercises. */
const [EXAMPLE, MCQ, PREDICT, FILL, WRITE] = fakeTopic().practice as [
  string,
  string,
  string,
  string,
  string,
]
const place = (item: string) => `place-item-${TOPIC}-${item}`

/** A saved answer or Check of a practice item. */
function attempt(item: string, correct: boolean): Attempt {
  return {
    id: `attempt-${item}-${correct}`,
    type: item === MCQ || item === PREDICT ? 'answer' : 'code_check',
    topic_id: TOPIC,
    item_id: item,
    correct,
    occurred_at: new Date(2026, 10, 6, 12).toISOString(),
  }
}

/**
 * Renders the fake topic at its practice part (or at `at`, as a link to a
 * place would open it), for a signed-in learner with these saved attempts.
 */
function renderPractice({
  attempts = [],
  at = 'practice',
  signedIn = true,
  loadAttempts = () => Promise.resolve(attempts),
}: {
  attempts?: Attempt[]
  at?: string
  signedIn?: boolean
  loadAttempts?: (topicId: string) => Promise<Attempt[]>
} = {}) {
  window.history.replaceState(null, '', `#${at}`)
  const { log, events } = recordingEventLog()
  render(
    <AuthProvider auth={fakeAuth(signedIn ? fakeUser() : null)}>
      <EventLogContext value={log}>
        <MemoryRouter>
          <TopicView
            topic={fakeTopic({ prerequisites: [] })}
            content={fakeContent(fakeTopic({ prerequisites: [] }))}
            loadAttempts={loadAttempts}
          />
        </MemoryRouter>
      </EventLogContext>
    </AuthProvider>,
  )
  return { events }
}

const practice = () => screen.getByRole('region', { name: 'Practice' })
/** The headings of the items on screen. */
const itemHeadings = () =>
  within(practice())
    .getAllByRole('heading', { level: 3 })
    .map((heading) => heading.textContent)
/** The line that says which question is on screen. */
const position = () =>
  within(practice())
    .getAllByRole('status')
    .find((status) => /Question|End of|Finding/.test(status.textContent))!
const squares = () =>
  within(screen.getByRole('list', { name: 'Questions in this part' }))
const button = (name: string | RegExp) =>
  within(practice()).getByRole('button', { name })

/** Answers the multiple-choice question on screen. */
async function answerMcq(choice: string) {
  await userEvent.click(screen.getByRole('radio', { name: choice }))
  await userEvent.click(screen.getByRole('button', { name: 'Fairly sure' }))
}

describe('one practice question at a time', () => {
  beforeEach(() => {
    setFakeRunner()
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('shows only the first item not done yet', async () => {
    renderPractice({ attempts: [attempt(EXAMPLE, true), attempt(MCQ, true)] })
    expect(
      await within(practice()).findByText('Question 3 of 5'),
    ).toBeInTheDocument()
    expect(itemHeadings()).toEqual(['Predict the output'])
    // The others aren't drawn at all, so nothing gives them away.
    for (const item of [EXAMPLE, MCQ, FILL, WRITE]) {
      expect(document.getElementById(place(item))).toBeNull()
    }
    // The item keeps its number in the whole ladder, as the outline has it.
    expect(practice()).toHaveTextContent('Practice 3 of 5')
  })

  it('waits for the saved answers before choosing an item', async () => {
    // Every read of the history waits until the test lets it go.
    const waiting: ((attempts: Attempt[]) => void)[] = []
    const loaded = (attempts: Attempt[]) =>
      waiting.forEach((resolve) => resolve(attempts))
    renderPractice({
      loadAttempts: () => new Promise((resolve) => waiting.push(resolve)),
    })
    expect(practice()).toHaveTextContent('Finding where you are')
    expect(within(practice()).queryByRole('heading', { level: 3 })).toBeNull()
    loaded([attempt(EXAMPLE, true)])
    expect(
      await within(practice()).findByText('Question 2 of 5'),
    ).toBeInTheDocument()
  })

  it('moves on with Next after an answer, with focus on the new item', async () => {
    renderPractice({ attempts: [attempt(EXAMPLE, true)] })
    await within(practice()).findByText('Question 2 of 5')
    // Not answered yet: no forward button, only the quiet way past.
    expect(
      within(practice()).queryByRole('button', { name: /Next question/ }),
    ).toBeNull()
    await answerMcq('Hi')
    // The answer stays, with its explanation, until the learner moves on.
    expect(practice()).toHaveTextContent('print shows the text without quotes.')
    expect(itemHeadings()).toEqual(['Quick check'])
    const next = button(/Next question/)
    expect(next).toHaveClass(...PRIMARY_BUTTON.split(' '))

    await userEvent.click(next)
    expect(itemHeadings()).toEqual(['Predict the output'])
    expect(
      screen.getByRole('heading', { name: 'Predict the output' }),
    ).toHaveFocus()
    // Announced, and kept in the address so a reload opens the same item.
    expect(position()).toHaveTextContent('Question 3 of 5')
    expect(window.location.hash).toBe(`#${place(PREDICT)}`)
  })

  it('lets a wrong answer move on', async () => {
    renderPractice({ attempts: [attempt(EXAMPLE, true)] })
    await within(practice()).findByText('Question 2 of 5')
    await answerMcq('"Hi"')
    await userEvent.click(button(/Next question/))
    expect(itemHeadings()).toEqual(['Predict the output'])
    // On this visit it's marked tried, in the squares above.
    expect(
      squares().getByRole('link', {
        name: 'Practice 2: Tried, not right yet',
      }),
    ).toBeInTheDocument()
  })

  it('lets an item be skipped for now, which leaves it not done', async () => {
    const { events } = renderPractice()
    await within(practice()).findByText('Question 1 of 5')
    expect(itemHeadings()).toEqual(['Worked example: Say hello'])
    // A worked example is read and run, with nothing to pass, so the way
    // on from it is the forward button straight away.
    await userEvent.click(button(/Next question/))
    expect(itemHeadings()).toEqual(['Quick check'])
    await userEvent.click(button('Skip for now'))
    expect(itemHeadings()).toEqual(['Predict the output'])
    expect(
      squares().getByRole('link', { name: 'Practice 2: not done yet' }),
    ).toBeInTheDocument()
    // Skipping records nothing: only the page's own lesson view is saved.
    expect(events.map((event) => event.type)).toEqual(['lesson_view'])
  })

  it('offers Next, not Skip, once an exercise passes', async () => {
    setFakeRunner(fakeRunner({ check: allPassed('Greets') }))
    renderPractice({ at: place(FILL) })
    const fill = screen.getByRole('region', {
      name: 'Fill in the gaps: Say hello',
    })
    expect(within(fill).getByRole('button', { name: 'Skip for now' }))
    await userEvent.type(within(fill).getByLabelText('Python code'), 'print()')
    await userEvent.click(within(fill).getByRole('button', { name: 'Check' }))
    expect(
      await within(fill).findByRole('button', { name: /Next question/ }),
    ).toBeInTheDocument()
    expect(within(fill).queryByRole('button', { name: 'Skip for now' })).toBe(
      null,
    )
  })

  it('jumps to an item from its numbered square, or from the outline', async () => {
    renderPractice({ attempts: [attempt(MCQ, true)] })
    // The worked example is passed over: an item below it has been tried.
    await within(practice()).findByText('Question 3 of 5')
    // The square of the item on screen is marked as where the learner is.
    expect(
      squares().getByRole('link', { name: 'Practice 3: not done yet' }),
    ).toHaveAttribute('aria-current', 'location')

    await userEvent.click(
      squares().getByRole('link', { name: 'Practice 4: not done yet' }),
    )
    expect(itemHeadings()).toEqual(['Fill in the gaps: Say hello'])
    expect(
      screen.getByRole('heading', { name: 'Fill in the gaps: Say hello' }),
    ).toHaveFocus()

    // An item done before this visit is still there to look at again.
    const outline = screen.getByRole('navigation', {
      name: 'Your place in this topic',
    })
    await userEvent.click(
      within(outline).getByRole('link', { name: 'Practice 2: Done ✓' }),
    )
    expect(itemHeadings()).toEqual(['Quick check'])
    expect(practice()).toHaveTextContent('You got this one right already.')
    await userEvent.click(button('Show it again'))
    expect(screen.getAllByRole('radio').length).toBeGreaterThan(0)
    // Next from it goes to the next item below that isn't done.
    await userEvent.click(button(/Next question/))
    expect(itemHeadings()).toEqual(['Predict the output'])
  })

  it('opens at the item a link points to, and follows a changed address', async () => {
    renderPractice({ at: place(FILL) })
    expect(itemHeadings()).toEqual(['Fill in the gaps: Say hello'])
    expect(position()).toHaveTextContent('Question 4 of 5')
    // It stays there once the saved answers are known.
    await screen.findByTestId('topic-state')
    expect(itemHeadings()).toEqual(['Fill in the gaps: Say hello'])

    window.history.replaceState(null, '', `#${place(PREDICT)}`)
    window.dispatchEvent(new HashChangeEvent('hashchange'))
    expect(await screen.findByText('Question 3 of 5')).toBeInTheDocument()
    expect(itemHeadings()).toEqual(['Predict the output'])
  })

  it('opens at the item "Continue where you left off" remembers', async () => {
    localStorage.setItem(`place:${TOPIC}`, place(WRITE))
    renderPractice({ at: 'learn' })
    await userEvent.click(
      screen.getByRole('link', {
        name: 'Continue where you left off: Practice 5',
      }),
    )
    expect(itemHeadings()).toEqual(['Write it: Say hello'])
  })

  it('ends the part with a card that says how it went', async () => {
    renderPractice({
      attempts: [EXAMPLE, PREDICT, FILL, WRITE].map((item) =>
        attempt(item, true),
      ),
    })
    await within(practice()).findByText('Question 2 of 5')
    // While an item is on screen, its Next is the page's forward button.
    const nextPart = screen.getByRole('button', {
      name: 'Next: Part 3, Prove it',
    })
    expect(nextPart).not.toHaveClass(...PRIMARY_BUTTON.split(' '))

    await answerMcq('Hi')
    await userEvent.click(button(/Finish this part/))
    const end = screen.getByRole('region', { name: 'Part done' })
    expect(screen.getByRole('heading', { name: 'Part done' })).toHaveFocus()
    // The worked example has nothing to get right, so it isn't counted.
    expect(end).toHaveTextContent("You've got 4 of 4 right.")
    expect(end).toHaveTextContent(
      'The next part, Prove it, is the button below',
    )
    expect(position()).toHaveTextContent('End of this part')
    // The way on is the same button as ever, and it's the forward one now.
    expect(nextPart).toHaveClass(...PRIMARY_BUTTON.split(' '))
    // The end card isn't a place of its own: the address names the part.
    expect(window.location.hash).toBe('#practice')
  })

  it('lists what is still to do on the end card', async () => {
    renderPractice({
      attempts: [EXAMPLE, MCQ, PREDICT].map((item) => attempt(item, true)),
    })
    await within(practice()).findByText('Question 4 of 5')
    await userEvent.click(button('Skip for now'))
    await userEvent.click(button('Skip for now'))
    const end = screen.getByRole('region', { name: 'End of this part' })
    expect(end).toHaveTextContent("You've got 2 of 4 right.")
    expect(end).toHaveTextContent('Still to do')
    await userEvent.click(
      within(end).getByRole('button', { name: 'Practice 4' }),
    )
    expect(itemHeadings()).toEqual(['Fill in the gaps: Say hello'])
  })

  it('opens a finished part at its end card', async () => {
    renderPractice({
      attempts: fakeTopic().practice.map((item) => attempt(item, true)),
      at: 'practice',
    })
    expect(
      await screen.findByRole('region', { name: 'Part done' }),
    ).toHaveTextContent("You've got 4 of 4 right.")
    // Every item is still a square away.
    await userEvent.click(
      squares().getByRole('link', { name: 'Practice 1: Done ✓' }),
    )
    expect(itemHeadings()).toEqual(['Worked example: Say hello'])
  })

  it('counts a signed-out visit by what was got right on it', async () => {
    renderPractice({ signedIn: false })
    expect(position()).toHaveTextContent('Question 1 of 5')
    await userEvent.click(button(/Next question/))
    await answerMcq('Hi')
    await userEvent.click(button(/Next question/))
    await userEvent.click(button('Skip for now'))
    await userEvent.click(button('Skip for now'))
    await userEvent.click(button('Skip for now'))
    expect(
      screen.getByRole('region', { name: 'End of this part' }),
    ).toHaveTextContent('You got 1 of 4 right on this visit.')
  })

  it('shows all questions when asked, and remembers it on this device', async () => {
    renderPractice()
    await within(practice()).findByText('Question 1 of 5')
    await userEvent.click(button('Show all questions'))
    expect(itemHeadings()).toEqual([
      'Worked example: Say hello',
      'Quick check',
      'Predict the output',
      'Fill in the gaps: Say hello',
      'Write it: Say hello',
    ])
    expect(within(practice()).queryByText(/Question \d of 5/)).toBeNull()

    // A later visit opens as the list. (Storage is read here, before the
    // test's cleanup clears it.)
    expect(localStorage.getItem('practice:show-all')).toBe('yes')
    cleanup()
    localStorage.setItem('practice:show-all', 'yes')
    renderPractice()
    await screen.findByTestId('topic-state')
    expect(itemHeadings()).toHaveLength(5)

    // And back to one at a time, which is forgotten in turn.
    await userEvent.click(button('Show one question at a time'))
    expect(itemHeadings()).toEqual(['Worked example: Say hello'])
    expect(localStorage.getItem('practice:show-all')).toBeNull()
  })

  it('times an item from the first touch of it, never while it is not shown', async () => {
    // A clock the test moves by hand.
    let now = Date.now()
    vi.spyOn(Date, 'now').mockImplementation(() => now)
    const { events } = renderPractice()
    await within(practice()).findByText('Question 1 of 5')
    // A minute on the first item, while the question isn't on the page.
    now += 60_000
    await userEvent.click(button(/Next question/))
    // Ten more seconds reading the question before touching it.
    now += 10_000
    await userEvent.click(screen.getByRole('radio', { name: 'Hi' }))
    now += 2_000
    await userEvent.click(screen.getByRole('button', { name: 'Fairly sure' }))
    // One answer, timed from the click on the choice: the same event, with
    // the same context, as when every item was on the page.
    expect(events.slice(1)).toEqual([
      {
        type: 'answer',
        topic_id: TOPIC,
        item_id: MCQ,
        item_rev: 1,
        context: 'practice',
        correct: true,
        duration_ms: 2_000,
        data: { choice: 0, choice_text: 'Hi', confidence: 'fair' },
      },
    ])
  })
})
