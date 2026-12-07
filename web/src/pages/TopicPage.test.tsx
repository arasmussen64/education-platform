import { act, cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../auth/AuthProvider.tsx'
import { fetchStepsOpened } from '../checkpoints/stepsOpened.ts'
import { getTopic } from '../content/content.ts'
import type { Topic, TopicContent } from '../content/types.ts'
import { EventLogContext } from '../events/eventLogContext.ts'
import { EventsProvider } from '../events/EventsProvider.tsx'
import { gradeExplanation } from '../explain/grade.ts'
import { fakeAuth, fakeUser } from '../test/fakeAuth.ts'
import type { Attempt } from '../followups/followUps.ts'
import {
  fakeCheckpointContent,
  fakeContent,
  fakeExercise,
  fakeTopic,
  MCQ,
} from '../test/fakeContent.tsx'
import { fakeEventsClient, recordingEventLog } from '../test/fakeEvents.ts'
import { fakeLongContent } from '../test/fakeLongTopic.ts'
import { allPassed, fakeRunner, oneFailed } from '../test/fakePython.ts'
import { setFakeRunner } from '../test/mockPython.ts'
import { TopicView } from './TopicPage.tsx'

vi.mock('../python/runner.ts', () =>
  import('../test/mockPython.ts').then((module) => module.mockRunnerModule()),
)
vi.mock(
  '../components/CodeEditor.tsx',
  () => import('../test/FakeCodeEditor.tsx'),
)
// Explanations are graded by the AI proxy; tests say what it answers.
vi.mock('../explain/grade.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../explain/grade.ts')>()),
  gradeExplanation: vi.fn(),
}))
// When the learner opened a checkpoint's steps comes from the server too:
// never, unless a test says otherwise.
vi.mock('../checkpoints/stepsOpened.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../checkpoints/stepsOpened.ts')>()),
  fetchStepsOpened: vi.fn(),
}))
beforeEach(() => {
  vi.mocked(fetchStepsOpened).mockResolvedValue([])
})

/** Noon on November 6, wherever the test runs. */
const NOV_6 = new Date(2026, 10, 6, 12)

/** A passing Check, as the server would send it back. */
function passedCheck(item: string, topicId = 'py.values-and-types'): Attempt {
  return {
    id: `check-${topicId}-${item}`,
    type: 'code_check',
    topic_id: topicId,
    item_id: item,
    correct: true,
    occurred_at: NOV_6.toISOString(),
  }
}

/** A graded explanation that passed. */
function explainPassed(topicId = 'py.values-and-types'): Attempt {
  return {
    id: `explain-${topicId}`,
    type: 'explain_submit',
    topic_id: topicId,
    item_id: 'explain',
    correct: true,
    occurred_at: NOV_6.toISOString(),
  }
}

/**
 * Passing proof checks for everything a topic builds on, so the topic isn't
 * Locked (F8). The prerequisites are real topics, with real proof checks.
 */
function unlocked(topic: Topic): Attempt[] {
  return topic.prerequisites.flatMap((id) => {
    const prerequisite = getTopic(id)
    if (!prerequisite) return []
    return [
      passedCheck(prerequisite.prove.build ?? '', id),
      passedCheck(prerequisite.prove.debug ?? '', id),
      explainPassed(id),
    ]
  })
}

/**
 * Opens the page as a link to a place on it would ("#prove-it"), so the
 * part that holds the place is the one on screen (ADR-0025).
 */
function openAt(anchor: string) {
  window.history.replaceState(null, '', `#${anchor}`)
}

/**
 * Makes a practice part list every item at once, as the learner's "Show all
 * questions" choice does (ADR-0025, amended 2026-12-06). Without it a part
 * shows one item at a time.
 */
function showAllQuestions() {
  localStorage.setItem('practice:show-all', 'yes')
}

/** The numbered squares above the one practice item on screen. */
function squares() {
  return within(screen.getByRole('list', { name: 'Questions in this part' }))
}

/**
 * Renders a topic for a signed-in learner (unless `signedIn` is false), with
 * what it builds on already learned, so the whole page shows. `at` opens it
 * at the part holding that place, as a link would.
 */
function renderTopic(
  topic: Topic = fakeTopic(),
  content: TopicContent | null = fakeContent(topic),
  {
    signedIn = true,
    loadAttempts = vi.fn((_topicId: string) =>
      Promise.resolve<Attempt[]>(unlocked(topic)),
    ),
    at,
    path,
  }: {
    signedIn?: boolean
    loadAttempts?: (topicId: string) => Promise<Attempt[]>
    at?: string
    /** The page's address, for a test about its query (?for=…). */
    path?: string
  } = {},
) {
  if (at) openAt(at)
  const { log, events } = recordingEventLog()
  render(
    <AuthProvider auth={fakeAuth(signedIn ? fakeUser() : null)}>
      <EventLogContext value={log}>
        <MemoryRouter initialEntries={path ? [path] : undefined}>
          <TopicView
            topic={topic}
            content={content}
            loadAttempts={loadAttempts}
          />
        </MemoryRouter>
      </EventLogContext>
    </AuthProvider>,
  )
  return { events, loadAttempts }
}

/** The text of each item heading in a section, in order. */
function itemHeadings(section: HTMLElement) {
  return within(section)
    .getAllByRole('heading', { level: 3 })
    .map((heading) => heading.textContent)
}

describe('the topic page', () => {
  beforeEach(() => {
    setFakeRunner()
  })

  it('shows where the topic fits and what it builds on', () => {
    renderTopic()
    expect(
      screen.getByRole('heading', { level: 1, name: 'Values and types' }),
    ).toBeInTheDocument()
    // With more than one track, the header names the track too.
    expect(
      screen.getByText('Python Foundations · Module 1: First programs'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Programs and print' }),
    ).toHaveAttribute('href', '/topic/py.programs-and-print')
    expect(
      screen.getByText(/About 30 minutes for the whole topic/),
    ).toBeInTheDocument()
  })

  it('teaches with an intro, the main resource, a recap and more resources', () => {
    renderTopic()
    const learn = screen.getByRole('region', { name: 'Learn' })
    expect(within(learn).getByText('What to watch for')).toBeInTheDocument()
    expect(within(learn).getByText('Recap')).toBeInTheDocument()
    expect(
      within(learn).getByTitle('Python values, explained'),
    ).toHaveAttribute(
      'src',
      'https://www.youtube-nocookie.com/embed/abc123?start=65&end=190&rel=0',
    )
    expect(learn).toHaveTextContent('(1:05–3:10)')
    // The player shows the whole video's length, so the page says how long
    // the clip is, and that it stops by itself.
    expect(learn).toHaveTextContent(
      'This clip: 1:05 to 3:10 (about 2 minutes).',
    )
    expect(learn).toHaveTextContent('it stops by itself at 3:10')
    expect(learn).toHaveTextContent('License: CC BY 4.0')
    expect(
      within(learn).getByRole('link', { name: 'The Python tutorial: numbers' }),
    ).toHaveAttribute(
      'href',
      'https://docs.python.org/3/tutorial/introduction.html',
    )
  })

  it('shows a reading as a link, credited with its license once', () => {
    renderTopic(
      fakeTopic({
        resources: [
          {
            title: 'A good chapter',
            url: 'https://example.com/chapter',
            type: 'reading',
            use: 'link',
            license: 'CC BY 4.0',
          },
        ],
      }),
    )
    const learn = screen.getByRole('region', { name: 'Learn' })
    expect(
      within(learn).getByRole('link', { name: /A good chapter/ }),
    ).toHaveAttribute('href', 'https://example.com/chapter')
    expect(learn).toHaveTextContent('License: CC BY 4.0.')
    expect(within(learn).getAllByText(/A good chapter/)).toHaveLength(1)
  })

  it('plays a further video in the page, and lists what it cannot embed', () => {
    renderTopic(
      fakeTopic({
        resources: [
          {
            title: 'A good chapter',
            url: 'https://example.com/chapter',
            type: 'reading',
            use: 'link',
            license: 'CC BY 4.0',
          },
          {
            title: 'The same idea, drawn',
            url: 'https://www.youtube.com/watch?v=drawn123',
            type: 'video',
            use: 'embed',
            license: 'Standard YouTube licence (official embed)',
          },
          {
            title: 'A talk that may not be embedded',
            url: 'https://www.youtube.com/watch?v=talk456',
            type: 'video',
            use: 'link',
            license: 'Standard YouTube licence (linked, not embedded)',
          },
        ],
      }),
    )
    const learn = screen.getByRole('region', { name: 'Learn' })
    expect(within(learn).getByTitle('The same idea, drawn')).toHaveAttribute(
      'src',
      'https://www.youtube-nocookie.com/embed/drawn123?rel=0',
    )
    expect(
      within(learn).getByRole('link', {
        name: 'A talk that may not be embedded',
      }),
    ).toHaveAttribute('href', 'https://www.youtube.com/watch?v=talk456')
    expect(within(learn).getAllByRole('list')).toHaveLength(1)
  })

  it("shows a reading's own words in the lesson when the topic holds a copy (ADR-0031)", async () => {
    const copy = {
      by: 'the Example Foundation',
      license_url: 'https://example.com/license',
      retrieved: '2026-11-21',
      words: 40,
      changes: 'Only section 2.',
    }
    const topic = fakeTopic({
      resources: [
        {
          title: 'A good chapter',
          url: 'https://example.com/chapter',
          type: 'reading',
          use: 'embed',
          license: 'CC BY 4.0',
          text: { ...copy, file: 'readings/chapter.html' },
        },
        {
          title: 'A further page',
          url: 'https://example.com/further',
          type: 'reading',
          use: 'embed',
          license: 'CC BY-SA 4.0',
          text: { ...copy, file: 'readings/further.html' },
        },
      ],
    })
    let furtherLoads = 0
    renderTopic(topic, {
      ...fakeContent(topic),
      readings: {
        'readings/chapter.html': () =>
          Promise.resolve('<h3>Section 2</h3><p>The chapter itself.</p>'),
        'readings/further.html': () => {
          furtherLoads += 1
          return Promise.resolve('<p>The further page itself.</p>')
        },
      },
    })
    const learn = screen.getByRole('region', { name: 'Learn' })
    expect(await within(learn).findByText('The chapter itself.')).toBeVisible()
    // Whose words they are, under which licence, and what was changed.
    expect(learn).toHaveTextContent('by the Example Foundation')
    expect(learn).toHaveTextContent('Changes: Only section 2.')
    expect(
      within(learn).getByRole('link', { name: 'CC BY 4.0' }),
    ).toHaveAttribute('href', 'https://example.com/license')
    expect(
      within(learn).getAllByRole('link', { name: /Open the original/ })[0],
    ).toHaveAttribute('href', 'https://example.com/chapter')

    // A further reading is folded, and downloaded only when it's opened.
    expect(furtherLoads).toBe(0)
    await userEvent.click(within(learn).getByText('Read here: A further page'))
    expect(
      await within(learn).findByText('The further page itself.'),
    ).toBeVisible()
    expect(furtherLoads).toBe(1)
  })

  it('says so when the outside page is only for going deeper (ADR-0031)', () => {
    renderTopic(
      fakeTopic({
        resources: [
          {
            title: 'A good chapter',
            url: 'https://example.com/chapter',
            type: 'reading',
            use: 'link',
            license: 'Copyright Example; linked, not copied',
            optional: true,
          },
        ],
      }),
    )
    const learn = screen.getByRole('region', { name: 'Learn' })
    expect(learn).toHaveTextContent('Go deeper (optional).')
    expect(learn).toHaveTextContent(
      'The lesson above covers everything this topic asks of you.',
    )
    expect(
      within(learn).getByRole('link', { name: /A good chapter/ }),
    ).toHaveAttribute('href', 'https://example.com/chapter')
  })

  it('lists the practice ladder in order, when asked for all of it', () => {
    showAllQuestions()
    renderTopic(fakeTopic(), fakeContent(), { at: 'practice' })
    const practice = screen.getByRole('region', { name: 'Practice' })
    expect(itemHeadings(practice)).toEqual([
      'Worked example: Say hello',
      'Quick check',
      'Predict the output',
      'Fill in the gaps: Say hello',
      'Write it: Say hello',
    ])
    expect(within(practice).getByText('Practice 1 of 5')).toBeInTheDocument()
  })

  it("mixes in a question from an earlier topic, after this topic's own (F5)", async () => {
    const earlier = fakeTopic({
      id: 'py.programs-and-print',
      title: 'Programs and print',
      prerequisites: [],
    })
    const { log, events } = recordingEventLog()
    showAllQuestions()
    openAt('practice')
    render(
      <AuthProvider auth={fakeAuth(fakeUser())}>
        <EventLogContext value={log}>
          <MemoryRouter>
            <TopicView
              topic={fakeTopic()}
              content={fakeContent()}
              interleaved={{
                content: fakeContent(earlier),
                itemId: 'mcq-print',
              }}
              loadAttempts={vi.fn((_topicId: string) =>
                Promise.resolve(unlocked(fakeTopic())),
              )}
            />
          </MemoryRouter>
        </EventLogContext>
      </AuthProvider>,
    )
    const practice = screen.getByRole('region', { name: 'Practice' })
    expect(itemHeadings(practice)).toEqual([
      'Worked example: Say hello',
      'Quick check',
      'Predict the output',
      'Quick check',
      'Fill in the gaps: Say hello',
      'Write it: Say hello',
    ])
    expect(
      within(practice).getByText('Practice 4 of 6 · from Programs and print'),
    ).toBeInTheDocument()
    expect(practice).toHaveTextContent('One question is from an earlier topic')

    // Its answer is saved under the earlier topic, where it counts.
    const borrowed = screen.getAllByRole('region', { name: 'Quick check' })[1]!
    await userEvent.click(within(borrowed).getByRole('radio', { name: 'Hi' }))
    await userEvent.click(
      within(borrowed).getByRole('button', { name: 'Fairly sure' }),
    )
    expect(events.at(-1)).toMatchObject({
      type: 'answer',
      topic_id: 'py.programs-and-print',
      item_id: 'mcq-print',
      context: 'practice',
      correct: true,
    })
  })

  it('has the three proof checks, without revealing the model answer', () => {
    renderTopic(fakeTopic(), fakeContent(), { at: 'prove-it' })
    const prove = screen.getByRole('region', { name: 'Prove it' })
    expect(itemHeadings(prove)).toEqual([
      'Build: Greet',
      'Debug: Fix the greeting',
      'Explain it back',
    ])
    expect(prove).toHaveTextContent('Why is "5" different from 5?')
    expect(document.body).not.toHaveTextContent('SECRET MODEL ANSWER')
  })

  it('says when a topic is still being written', () => {
    renderTopic(fakeTopic({ status: 'planned' }), null)
    expect(screen.getByText(/still being written/)).toBeInTheDocument()
    expect(
      screen.queryByRole('region', { name: 'Practice' }),
    ).not.toBeInTheDocument()
  })

  it('marks drafts', () => {
    renderTopic(fakeTopic({ status: 'draft' }))
    expect(screen.getByText(/Draft: only shown/)).toBeInTheDocument()
  })

  it('asks signed-out learners to sign in to save their answers', () => {
    renderTopic(fakeTopic(), fakeContent(), {
      signedIn: false,
      at: 'prove-it',
    })
    expect(screen.getByText(/won't be saved/)).toBeInTheDocument()
    // At the top, and in the explain check, which needs a signed-in learner.
    const links = screen.getAllByRole('link', { name: 'Sign in' })
    expect(links).toHaveLength(2)
    for (const link of links) expect(link).toHaveAttribute('href', '/sign-in')
    expect(
      screen.getByText(/to have your explanation checked/),
    ).toBeInTheDocument()
  })
})

describe('what the topic page saves', () => {
  it('saves one lesson view when the page opens', () => {
    const { events } = renderTopic()
    expect(events).toEqual([
      {
        type: 'lesson_view',
        topic_id: 'py.values-and-types',
        context: 'learn',
        data: { resource: 'https://www.youtube.com/watch?v=abc123' },
      },
    ])
  })

  it('saves nothing for a topic that is still being written', () => {
    const { events } = renderTopic(fakeTopic({ status: 'planned' }), null)
    expect(events).toEqual([])
  })

  it('saves each answer with the item, its revision and the time it took', async () => {
    const { events } = renderTopic(fakeTopic(), fakeContent(), {
      at: 'practice',
    })
    // The part shows one item at a time: go to the quick question.
    await userEvent.click(
      await squares().findByRole('link', { name: 'Practice 2: not done yet' }),
    )
    await userEvent.click(screen.getByRole('radio', { name: 'Hi' }))
    await userEvent.click(
      within(screen.getByRole('region', { name: 'Quick check' })).getByRole(
        'button',
        { name: 'Fairly sure' },
      ),
    )
    expect(events.at(-1)).toEqual({
      type: 'answer',
      topic_id: 'py.values-and-types',
      item_id: 'mcq-print',
      item_rev: 1,
      context: 'practice',
      correct: true,
      duration_ms: expect.any(Number),
      data: { choice: 0, choice_text: 'Hi', confidence: 'fair' },
    })
  })

  it('saves proof checks as proof, with the code that was checked', async () => {
    setFakeRunner(fakeRunner({ check: allPassed('Greets') }))
    const { events } = renderTopic(fakeTopic(), fakeContent(), {
      at: 'prove-it',
    })
    const build = screen.getByRole('region', { name: 'Build: Greet' })
    await userEvent.type(within(build).getByLabelText('Python code'), 'print()')
    await userEvent.click(within(build).getByRole('button', { name: 'Check' }))

    await vi.waitFor(() =>
      expect(events.at(-1)).toMatchObject({
        type: 'code_check',
        item_id: 'build-hello',
        context: 'prove',
        correct: true,
        hints_used: 0,
        data: {
          code: 'print()',
          outcome: 'done',
          passed: 1,
          total: 1,
          failing: [],
        },
      }),
    )
  })
})

describe('a checkpoint page', () => {
  beforeEach(() => {
    setFakeRunner()
  })

  /**
   * Renders the fake checkpoint, with its module's topics learned; `history`
   * is what else the server says was tried.
   */
  function renderCheckpoint({
    signedIn = true,
    history = [] as Attempt[],
  } = {}) {
    const content = fakeCheckpointContent()
    const loadAttempts = vi.fn((_topicId: string) =>
      Promise.resolve([...unlocked(content.topic), ...history]),
    )
    return renderTopic(content.topic, content, { signedIn, loadAttempts })
  }

  const wayThrough = () =>
    screen.getByRole('region', { name: 'Stuck? Try it in steps' })

  async function openTheSteps() {
    await userEvent.click(
      within(wayThrough()).getByRole('button', { name: 'Show the steps' }),
    )
  }

  /** Checks the build once, and waits until a result shows. */
  async function checkTheBuild() {
    const build = screen.getByRole('region', { name: 'Build: Receipt' })
    await userEvent.click(within(build).getByRole('button', { name: 'Check' }))
    await vi.waitFor(() =>
      expect(within(build).queryAllByRole('listitem').length).toBeGreaterThan(
        0,
      ),
    )
  }

  /**
   * Renders the fake checkpoint with a real event log, so a Check passed
   * on the page counts toward its progress straight away.
   */
  function renderSavingCheckpoint() {
    const content = fakeCheckpointContent()
    render(
      <AuthProvider auth={fakeAuth(fakeUser())}>
        <EventsProvider client={fakeEventsClient()}>
          <MemoryRouter>
            <TopicView
              topic={content.topic}
              content={content}
              loadAttempts={vi.fn((_topicId: string) =>
                Promise.resolve(unlocked(content.topic)),
              )}
            />
          </MemoryRouter>
        </EventsProvider>
      </AuthProvider>,
    )
  }

  /** Waits until the learner's progress has loaded. */
  const progressLoaded = () =>
    screen.findByRole('list', { name: 'Your proof so far:' })

  it('says what it brings together, in place of a lesson', () => {
    renderCheckpoint()
    expect(
      screen.getByText(/About 60 minutes for the whole checkpoint/),
    ).toBeInTheDocument()
    const about = screen.getByRole('region', { name: 'About this checkpoint' })
    expect(about).toHaveTextContent('Print a formatted receipt.')
    expect(
      within(about).getByRole('link', { name: 'Strings and input' }),
    ).toHaveAttribute('href', '/topic/py.strings-and-input')
    expect(
      screen.queryByRole('region', { name: 'Learn' }),
    ).not.toBeInTheDocument()
  })

  it('has the three proof checks, and keeps the steps closed until asked', async () => {
    renderCheckpoint()
    expect(
      itemHeadings(screen.getByRole('region', { name: 'Prove it' })),
    ).toEqual(['Build: Receipt', 'Debug: Cinema tickets', 'Explain it back'])
    expect(document.body).not.toHaveTextContent('SECRET MODEL ANSWER')
    const toggle = within(wayThrough()).getByRole('button', {
      name: 'Show the steps',
    })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(
      within(wayThrough()).queryAllByRole('heading', { level: 3 }),
    ).toEqual([])

    await openTheSteps()
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await within(wayThrough()).findByRole('heading', {
      name: 'Build: Split the bill',
    })
    expect(itemHeadings(wayThrough())).toEqual([
      'Worked example: A shop receipt',
      'Fill in the gaps: Read the inputs',
      'Fill in the gaps: Work out the totals',
      'Fill in the gaps: Print the receipt',
      'Build: Split the bill',
    ])
    expect(
      within(wayThrough()).getByText('2. Build it in steps: step 1 of 3'),
    ).toBeInTheDocument()
    expect(
      within(wayThrough()).getByText('3. Prove it on a fresh version'),
    ).toBeInTheDocument()
  })

  it('suggests the steps after two failing Checks on the build', async () => {
    setFakeRunner(fakeRunner({ check: oneFailed('Adds it all up') }))
    renderCheckpoint()
    const suggestion = () =>
      screen.queryByRole('button', { name: 'Try it in steps' })

    await checkTheBuild()
    expect(suggestion()).not.toBeInTheDocument()
    await checkTheBuild()
    await vi.waitFor(() => expect(suggestion()).toBeInTheDocument())
    expect(
      screen.getByText('Stuck on the build? You can try it in steps.'),
    ).toBeInTheDocument()

    // It opens the steps and moves there, and then it's done its job.
    const scroll = vi.spyOn(Element.prototype, 'scrollIntoView')
    await userEvent.click(suggestion()!)
    const heading = screen.getByRole('heading', {
      name: 'Stuck? Try it in steps',
    })
    expect(heading).toHaveFocus()
    expect(scroll.mock.contexts).toContain(heading)
    expect(
      within(wayThrough()).getByRole('button', { name: 'Hide the steps' }),
    ).toHaveAttribute('aria-expanded', 'true')
    expect(suggestion()).not.toBeInTheDocument()
  })

  it('stops suggesting the steps once the build passes', async () => {
    const runner = setFakeRunner(
      fakeRunner({ check: oneFailed('Adds it all up') }),
    )
    renderCheckpoint()
    await checkTheBuild()
    await checkTheBuild()
    await screen.findByRole('button', { name: 'Try it in steps' })

    runner.check.mockResolvedValue(allPassed('Adds it all up'))
    await checkTheBuild()
    await vi.waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Try it in steps' }),
      ).not.toBeInTheDocument(),
    )
  })

  it("offers a fresh version the learner hasn't tried", async () => {
    const tried: Attempt = {
      id: 'tried',
      type: 'code_check',
      topic_id: 'py.m1.checkpoint',
      item_id: 'build-split',
      correct: false,
      occurred_at: '2026-11-05T10:00:00.000Z',
    }
    const { loadAttempts } = renderCheckpoint({ history: [tried] })
    await openTheSteps()
    expect(
      await within(wayThrough()).findByRole('heading', {
        name: 'Build: Fuel for a trip',
      }),
    ).toBeInTheDocument()
    expect(loadAttempts).toHaveBeenCalledWith('py.m1.checkpoint')
  })

  it('offers the first version when signed out, without reading history', async () => {
    const { loadAttempts } = renderCheckpoint({ signedIn: false })
    await openTheSteps()
    expect(
      within(wayThrough()).getByRole('heading', {
        name: 'Build: Split the bill',
      }),
    ).toBeInTheDocument()
    expect(loadAttempts).not.toHaveBeenCalled()
  })

  it('saves the fresh version as proof, and the steps as practice', async () => {
    setFakeRunner(fakeRunner({ check: allPassed('Splits it') }))
    const { events } = renderCheckpoint()
    await openTheSteps()
    const version = await within(wayThrough()).findByRole('region', {
      name: 'Build: Split the bill',
    })
    await userEvent.click(
      within(version).getByRole('button', { name: 'Check' }),
    )
    await vi.waitFor(() =>
      expect(events.at(-1)).toMatchObject({
        type: 'code_check',
        topic_id: 'py.m1.checkpoint',
        item_id: 'build-split',
        context: 'prove',
      }),
    )

    const step = within(wayThrough()).getByRole('region', {
      name: 'Fill in the gaps: Read the inputs',
    })
    await userEvent.click(within(step).getByRole('button', { name: 'Check' }))
    await vi.waitFor(() =>
      expect(events.at(-1)).toMatchObject({
        item_id: 'step-read',
        context: 'practice',
      }),
    )
  })

  // The explain prompt can walk through code much like the build's, so a
  // checkpoint keeps it out of sight until the build has passed (ADR-0012,
  // amended 2026-11-10).
  describe('its explain check', () => {
    const PROMPT = 'How does your receipt program work?'
    const CLOSED = 'Explain it back opens once your build passes.'

    const explainCard = () =>
      screen.getByRole('region', { name: 'Explain it back' })

    /** Nothing of the explain check but its heading and why it's closed. */
    function expectClosed() {
      expect(explainCard()).toHaveTextContent(CLOSED)
      expect(document.body).not.toHaveTextContent(PROMPT)
      expect(screen.queryByLabelText('Your explanation')).toBeNull()
    }

    function expectOpen() {
      expect(explainCard()).toHaveTextContent(PROMPT)
      expect(explainCard()).not.toHaveTextContent(CLOSED)
      expect(screen.getByLabelText('Your explanation')).toBeInTheDocument()
    }

    it('stays closed, prompt and all, until the build passes on the page', async () => {
      const runner = setFakeRunner(
        fakeRunner({ check: oneFailed('Adds it all up') }),
      )
      renderSavingCheckpoint()
      await progressLoaded()
      expectClosed()

      // A failing Check doesn't open it.
      await checkTheBuild()
      expectClosed()

      // A passing one does, with no reload.
      runner.check.mockResolvedValue(allPassed('Adds it all up'))
      await checkTheBuild()
      await vi.waitFor(expectOpen)
    })

    it('opens when a fresh version passes on the page, as that counts as the build', async () => {
      setFakeRunner(fakeRunner({ check: allPassed('Splits it') }))
      renderSavingCheckpoint()
      await progressLoaded()
      expectClosed()

      await openTheSteps()
      const version = await within(wayThrough()).findByRole('region', {
        name: 'Build: Split the bill',
      })
      await userEvent.click(
        within(version).getByRole('button', { name: 'Check' }),
      )
      await vi.waitFor(expectOpen)
    })

    it.each([
      ['the build', 'build-receipt'],
      ['a fresh version', 'build-fuel'],
    ])(
      'is open from the start once %s passed on an earlier visit',
      async (_which, item) => {
        renderCheckpoint({ history: [passedCheck(item, 'py.m1.checkpoint')] })
        await progressLoaded()
        expectOpen()
      },
    )

    it("doesn't open for the debug or the steps, only the build", async () => {
      renderCheckpoint({
        history: [
          passedCheck('debug-tickets', 'py.m1.checkpoint'),
          passedCheck('step-print', 'py.m1.checkpoint'),
        ],
      })
      await progressLoaded()
      expectClosed()
    })

    it("keeps what's typed once it's open, and can then be passed", async () => {
      vi.mocked(gradeExplanation).mockResolvedValue({
        status: 'graded',
        grading: {
          verdict: 'pass',
          rubric: [{ id: 'parts', met: true }],
          questions: [],
        },
        ai_call_id: 'call-1',
        model: 'claude-haiku-5-5',
      })
      setFakeRunner(fakeRunner({ check: allPassed('Adds it all up') }))
      renderSavingCheckpoint()
      await progressLoaded()
      await checkTheBuild()
      await vi.waitFor(expectOpen)

      const typed = 'It reads the prices, adds them up, then prints.'
      await userEvent.type(screen.getByLabelText('Your explanation'), typed)

      // Another Check changes the progress again. The open check must stay
      // the same one, not start over with an empty box.
      const debug = screen.getByRole('region', {
        name: 'Debug: Cinema tickets',
      })
      await userEvent.click(
        within(debug).getByRole('button', { name: 'Check' }),
      )
      await vi.waitFor(async () =>
        expect(await progressLoaded()).toHaveTextContent(/Debug: passed on/),
      )
      expect(screen.getByLabelText('Your explanation')).toHaveValue(typed)

      await userEvent.click(
        screen.getByRole('button', { name: 'Check my explanation' }),
      )
      await vi.waitFor(async () =>
        expect(await progressLoaded()).toHaveTextContent(/Explain: passed on/),
      )
      // All three have passed, so the checkpoint has.
      expect(screen.getByTestId('topic-state')).toHaveTextContent('Passed')
      expectOpen()
    })

    it('stays closed while the progress is loading, and says so', () => {
      const content = fakeCheckpointContent()
      renderTopic(content.topic, content, {
        // Never answers.
        loadAttempts: vi.fn(
          (_topicId: string) => new Promise<Attempt[]>(() => {}),
        ),
      })
      expectClosed()
      expect(explainCard()).toHaveTextContent('Checking whether it has…')
    })

    it("stays closed when the progress can't load, and opens after a retry", async () => {
      const content = fakeCheckpointContent()
      // Every read fails until the connection is "back". (More than the
      // progress reads the history, so failing only the first read wouldn't
      // do.)
      let offline = true
      const loadAttempts = vi.fn((_topicId: string) =>
        offline
          ? Promise.reject<Attempt[]>(new Error('Failed to fetch'))
          : Promise.resolve([
              ...unlocked(content.topic),
              passedCheck('build-receipt', 'py.m1.checkpoint'),
            ]),
      )
      renderTopic(content.topic, content, { loadAttempts })

      await vi.waitFor(() =>
        expect(explainCard()).toHaveTextContent(
          "Your progress here couldn't load, so the page can't tell whether it has.",
        ),
      )
      expectClosed()

      offline = false
      await userEvent.click(
        within(explainCard()).getByRole('button', { name: 'Try again' }),
      )
      await vi.waitFor(expectOpen)
    })

    it('stays closed for a signed-out visitor, whose build is never saved', async () => {
      setFakeRunner(fakeRunner({ check: allPassed('Adds it all up') }))
      renderCheckpoint({ signedIn: false })
      expectClosed()
      expect(
        within(explainCard()).getByRole('link', { name: 'Sign in' }),
      ).toHaveAttribute('href', '/sign-in')

      await checkTheBuild()
      expectClosed()
    })

    it('leaves a regular topic alone: its prompt shows from the start', async () => {
      renderTopic(fakeTopic(), fakeContent(), { at: 'prove-it' })
      const prompt = 'Why is "5" different from 5?'
      // While the progress is still loading...
      expect(explainCard()).toHaveTextContent(prompt)
      // ...and once it's known that nothing has passed yet.
      expect(await progressLoaded()).toHaveTextContent('Build: not passed yet')
      expect(explainCard()).toHaveTextContent(prompt)
      expect(document.body).not.toHaveTextContent(CLOSED)
      expect(screen.getByLabelText('Your explanation')).toBeInTheDocument()
    })
  })

  // The steps hand over most of the build's own program, so once they've
  // been opened, a pass of that build no longer proves it; a fresh version
  // does (ADR-0012, amended 2026-11-11).
  describe('once the steps are opened', () => {
    const CHECKPOINT = 'py.m1.checkpoint'
    const NOTICE = /passing the build below no longer counts as your proof/
    const PROMPT = 'How does your receipt program work?'
    const FRESH_VERSION_NEEDED =
      "Since you've opened the steps, that means a fresh version"

    const notice = () => screen.queryByText(NOTICE)
    const explainCard = () =>
      screen.getByRole('region', { name: 'Explain it back' })

    /** Opened on an earlier visit, at this time. */
    function openedBefore(occurred_at: string) {
      vi.mocked(fetchStepsOpened).mockResolvedValue([
        { topic_id: CHECKPOINT, occurred_at },
      ])
    }

    // Only Date is faked: the timers that waitFor and userEvent rely on stay
    // real.
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date('2026-11-11T12:00:00.000Z'))
      return () => vi.useRealTimers()
    })

    it('says so where the steps are offered, before they open', () => {
      renderCheckpoint()
      expect(wayThrough()).toHaveTextContent(
        'So once you open them, passing the build above no longer counts as your proof: a fresh version does.',
      )
      expect(notice()).not.toBeInTheDocument()
    })

    it('says so in the suggestion after two failing Checks, whose button opens them at once', async () => {
      setFakeRunner(fakeRunner({ check: oneFailed('Adds it all up') }))
      const { events } = renderCheckpoint()
      await checkTheBuild()
      await checkTheBuild()
      const suggestion = await screen.findByRole('button', {
        name: 'Try it in steps',
      })
      expect(suggestion.closest('p')).toHaveTextContent(
        "Once you've opened the steps, that fresh version is your proof instead of this build.",
      )
      // Nothing is saved until the learner chooses.
      expect(events.filter((event) => event.type === 'hint')).toEqual([])
    })

    it("saves the first opening on each visit, as a hint on the checkpoint's build", async () => {
      const { events } = renderCheckpoint()
      await openTheSteps()
      await userEvent.click(
        within(wayThrough()).getByRole('button', { name: 'Hide the steps' }),
      )
      await openTheSteps()
      const hints = events.filter((event) => event.type === 'hint')
      expect(hints).toHaveLength(1)
      expect(hints[0]).toMatchObject({
        topic_id: CHECKPOINT,
        item_id: 'build-receipt',
        context: 'prove',
        data: { source: 'steps' },
      })
    })

    it('says by the build that a fresh version proves it now, and goes there', async () => {
      renderCheckpoint()
      await openTheSteps()
      await userEvent.click(
        within(wayThrough()).getByRole('button', { name: 'Hide the steps' }),
      )
      // Above the build, where the learner would come back to finish it.
      const proveIt = screen.getByRole('region', { name: 'Prove it' })
      expect(within(proveIt).getByText(NOTICE)).toBeInTheDocument()

      const scroll = vi.spyOn(Element.prototype, 'scrollIntoView')
      await userEvent.click(
        screen.getByRole('button', { name: 'Prove it on a fresh version' }),
      )
      const heading = screen.getByRole('heading', {
        name: 'Stuck? Try it in steps',
      })
      expect(heading).toHaveFocus()
      expect(scroll.mock.contexts).toContain(heading)
      expect(
        within(wayThrough()).getByRole('button', { name: 'Hide the steps' }),
      ).toHaveAttribute('aria-expanded', 'true')
    })

    it("doesn't count a pass of the build after them, but does a fresh version's", async () => {
      setFakeRunner(fakeRunner({ check: allPassed('Adds it all up') }))
      renderSavingCheckpoint()
      await progressLoaded()
      await openTheSteps()

      // Five minutes later, the learner goes back up and passes the build.
      vi.setSystemTime(new Date('2026-11-11T12:05:00.000Z'))
      await checkTheBuild()
      expect(await progressLoaded()).toHaveTextContent('Build: not passed yet')
      expect(notice()).toBeInTheDocument()
      expect(explainCard()).toHaveTextContent(FRESH_VERSION_NEEDED)
      expect(document.body).not.toHaveTextContent(PROMPT)

      const version = await within(wayThrough()).findByRole('region', {
        name: 'Build: Split the bill',
      })
      await userEvent.click(
        within(version).getByRole('button', { name: 'Check' }),
      )
      await vi.waitFor(async () =>
        expect(await progressLoaded()).toHaveTextContent(/Build: passed on/),
      )
      expect(notice()).not.toBeInTheDocument()
      expect(explainCard()).toHaveTextContent(PROMPT)
    })

    it('keeps a build passed on this visit before the steps were opened', async () => {
      setFakeRunner(fakeRunner({ check: allPassed('Adds it all up') }))
      renderSavingCheckpoint()
      await progressLoaded()
      await checkTheBuild()
      await vi.waitFor(async () =>
        expect(await progressLoaded()).toHaveTextContent(/Build: passed on/),
      )

      // Five minutes later, curious, the learner opens the steps.
      vi.setSystemTime(new Date('2026-11-11T12:05:00.000Z'))
      await openTheSteps()
      expect(await progressLoaded()).toHaveTextContent(/Build: passed on/)
      expect(notice()).not.toBeInTheDocument()
      expect(explainCard()).toHaveTextContent(PROMPT)
    })

    it('remembers the steps were opened on an earlier visit', async () => {
      setFakeRunner(fakeRunner({ check: oneFailed('Adds it all up') }))
      openedBefore('2026-11-05T12:00:00.000Z')
      // The build passed after that, on Nov 6.
      renderCheckpoint({ history: [passedCheck('build-receipt', CHECKPOINT)] })
      expect(await progressLoaded()).toHaveTextContent('Build: not passed yet')
      expect(notice()).toBeInTheDocument()
      expect(explainCard()).toHaveTextContent(FRESH_VERSION_NEEDED)
      expect(document.body).not.toHaveTextContent(PROMPT)

      // The notice already points at the steps, so the suggestion to try
      // them doesn't come as well.
      await checkTheBuild()
      await checkTheBuild()
      expect(
        screen.queryByRole('button', { name: 'Try it in steps' }),
      ).not.toBeInTheDocument()
    })

    it('still counts a build passed before they were opened', async () => {
      openedBefore('2026-11-07T12:00:00.000Z')
      // Passed on Nov 6, the day before.
      renderCheckpoint({ history: [passedCheck('build-receipt', CHECKPOINT)] })
      expect(await progressLoaded()).toHaveTextContent(/Build: passed on/)
      expect(notice()).not.toBeInTheDocument()
      expect(explainCard()).toHaveTextContent(PROMPT)
    })

    it('counts the build in history with no record of the steps, as before', async () => {
      // Openings were first saved on 2026-11-11: older history has none.
      renderCheckpoint({ history: [passedCheck('build-receipt', CHECKPOINT)] })
      expect(await progressLoaded()).toHaveTextContent(/Build: passed on/)
      expect(notice()).not.toBeInTheDocument()
    })
  })

  // A checkpoint can have further parts after its build and debug, each a
  // proof check of its own (ADR-0012, amended 2026-11-11).
  describe('with further parts', () => {
    const CHECKPOINT = 'py.m1.checkpoint'

    /**
     * The fake checkpoint with Part 3, a build with one fresh version, and
     * Part 4, a debug with none.
     */
    function withParts(): TopicContent {
      const content = fakeCheckpointContent()
      const parts = [
        fakeExercise({ id: 'build-badge', stage: 'build', title: 'Badges' }),
        fakeExercise({ id: 'build-badge-b', stage: 'build', title: 'Cards' }),
        fakeExercise({
          id: 'debug-badge',
          stage: 'debug',
          title: 'Broken badges',
          starter: 'print("Helo")',
        }),
      ]
      return {
        ...content,
        topic: {
          ...content.topic,
          prove: {
            ...content.topic.prove,
            more: [
              { id: 'build-badge', versions: ['build-badge-b'] },
              { id: 'debug-badge' },
            ],
          },
        },
        exercises: {
          ...content.exercises,
          ...Object.fromEntries(parts.map((part) => [part.id, part])),
        },
      }
    }

    /** What the server says was tried, besides the module's topics. */
    function historyOf(content: TopicContent, history: Attempt[]) {
      return vi.fn((_topicId: string) =>
        Promise.resolve([...unlocked(content.topic), ...history]),
      )
    }

    /** Renders it, recording what the page saves. */
    function renderParts(history: Attempt[] = []) {
      const content = withParts()
      return renderTopic(content.topic, content, {
        loadAttempts: historyOf(content, history),
      })
    }

    /**
     * Renders it with a real event log, so a Check passed on the page
     * counts toward its progress straight away.
     */
    function renderSavingParts(history: Attempt[]) {
      const content = withParts()
      render(
        <AuthProvider auth={fakeAuth(fakeUser())}>
          <EventsProvider client={fakeEventsClient()}>
            <MemoryRouter>
              <TopicView
                topic={content.topic}
                content={content}
                loadAttempts={historyOf(content, history)}
              />
            </MemoryRouter>
          </EventsProvider>
        </AuthProvider>,
      )
    }

    /** "Nov 6", as the page writes a date. */
    const shortDate = (date: Date) =>
      date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    const proveIt = () => screen.getByRole('region', { name: 'Prove it' })
    const rows = async () =>
      within(await progressLoaded())
        .getAllByRole('listitem')
        .map((row) => row.textContent)

    it('shows each part in order, numbered, after the debug and before the explain', () => {
      renderParts()
      expect(itemHeadings(proveIt())).toEqual([
        'Build: Receipt',
        'Debug: Cinema tickets',
        'Build: Badges',
        'Debug: Broken badges',
        'Explain it back',
      ])
      for (const part of ['Part 1', 'Part 2', 'Part 3', 'Part 4']) {
        expect(within(proveIt()).getByText(part)).toBeInTheDocument()
      }
      expect(proveIt()).toHaveTextContent(
        "These five checks show you can use everything in this module on your own: four parts to build or fix, and an explanation of how it all works. No hints here. If you get stuck on part 1, there's a way through it below.",
      )
    })

    it('lists every part in the proof so far, by its number', async () => {
      renderParts([passedCheck('build-badge', CHECKPOINT)])
      expect(await rows()).toEqual([
        '○ Part 1, build: not passed yet',
        '○ Part 2, debug: not passed yet',
        `✓ Part 3, build: passed on ${shortDate(NOV_6)}`,
        '○ Part 4, debug: not passed yet',
        '○ Explain: not passed yet',
      ])
    })

    it("counts a pass of a part's fresh version as the part", async () => {
      renderParts([passedCheck('build-badge-b', CHECKPOINT)])
      expect((await rows())[2]).toBe(
        `✓ Part 3, build: passed on ${shortDate(NOV_6)}`,
      )
    })

    it("offers a part's fresh version one click away, and saves it as proof", async () => {
      setFakeRunner(fakeRunner({ check: allPassed('Makes cards') }))
      const { events } = renderParts()
      // Part 4 has no fresh version, so it offers none.
      expect(
        screen.queryByRole('button', { name: /fresh version of part 4/ }),
      ).not.toBeInTheDocument()
      const toggle = screen.getByRole('button', {
        name: 'Try a fresh version of part 3',
      })
      expect(toggle).toHaveAttribute('aria-expanded', 'false')
      expect(
        screen.queryByRole('heading', { name: 'Build: Cards' }),
      ).not.toBeInTheDocument()

      await userEvent.click(toggle)
      expect(toggle).toHaveAttribute('aria-expanded', 'true')
      expect(toggle).toHaveAccessibleName('Hide the fresh version of part 3')
      const version = await screen.findByRole('region', {
        name: 'Build: Cards',
      })
      expect(version).toHaveTextContent('Part 3, fresh version')
      await userEvent.click(
        within(version).getByRole('button', { name: 'Check' }),
      )
      await vi.waitFor(() =>
        expect(events.at(-1)).toMatchObject({
          type: 'code_check',
          topic_id: CHECKPOINT,
          item_id: 'build-badge-b',
          context: 'prove',
        }),
      )
    })

    it('is Passed only once every part has passed, and a part passed on the page counts', async () => {
      setFakeRunner(fakeRunner({ check: allPassed('Makes badges') }))
      renderSavingParts([
        passedCheck('build-receipt', CHECKPOINT),
        passedCheck('debug-tickets', CHECKPOINT),
        explainPassed(CHECKPOINT),
        passedCheck('debug-badge', CHECKPOINT),
      ])
      await progressLoaded()
      expect(screen.getByTestId('topic-state')).toHaveTextContent('In progress')

      const part3 = screen.getByRole('region', { name: 'Build: Badges' })
      await userEvent.click(
        within(part3).getByRole('button', { name: 'Check' }),
      )
      await vi.waitFor(() =>
        expect(screen.getByTestId('topic-state')).toHaveTextContent('Passed'),
      )
    })

    it('keeps the explain closed until the part 1 build passes, and says which build', async () => {
      // Another part passing doesn't open it.
      renderParts([passedCheck('build-badge', CHECKPOINT)])
      await progressLoaded()
      expect(
        screen.getByRole('region', { name: 'Explain it back' }),
      ).toHaveTextContent(
        'Explain it back opens once your part 1 build passes.',
      )
      expect(screen.queryByLabelText('Your explanation')).toBeNull()
    })

    it('opens the explain once the part 1 build passes, before the other parts have', async () => {
      renderParts([passedCheck('build-receipt', CHECKPOINT)])
      await progressLoaded()
      expect(screen.getByLabelText('Your explanation')).toBeInTheDocument()
    })

    // The way through is for part 1 alone, and the steps rule is part 1's
    // alone, so with another build on the page the notes say which.
    it('says the way through is for part 1, and that the other parts still count', async () => {
      renderParts()
      expect(wayThrough()).toHaveTextContent(
        "If you're stuck on part 1, the first build, take it one stage at a time:",
      )
      expect(wayThrough()).toHaveTextContent(
        'So once you open them, passing part 1 above no longer counts as your proof: a fresh version does.',
      )
      expect(wayThrough()).toHaveTextContent(
        'The steps show nothing of the other parts, so they count whenever they pass.',
      )
      // "Parts" names the proof checks here, not the way through's stages.
      expect(wayThrough()).not.toHaveTextContent('three parts')

      await progressLoaded()
      await openTheSteps()
      const notice = await screen.findByText(
        /passing part 1 below no longer counts as your proof/,
      )
      expect(notice).toHaveTextContent(
        'Your other parts count whenever they pass.',
      )
    })

    it('suggests the steps for part 1 after two failing Checks on it', async () => {
      setFakeRunner(fakeRunner({ check: oneFailed('Adds it all up') }))
      renderParts()
      await checkTheBuild()
      await checkTheBuild()
      const suggestion = await screen.findByRole('button', {
        name: 'Try it in steps',
      })
      expect(suggestion.closest('p')).toHaveTextContent(
        "Stuck on part 1? That's normal on a checkpoint. Try it in steps: a solved example, then part 1 a piece at a time, with hints, then a fresh version to prove it.",
      )
      expect(
        screen.getByText('Stuck on part 1? You can try it in steps.'),
      ).toBeInTheDocument()
    })

    it('leaves a checkpoint without further parts as it was', async () => {
      renderCheckpoint()
      expect(within(proveIt()).queryByText('Part 1')).not.toBeInTheDocument()
      expect(proveIt()).toHaveTextContent(
        'Three checks show you can use everything in this module on your own: build a program from a blank editor, fix code with several bugs, and explain how it works.',
      )
      expect(
        screen.queryByRole('button', { name: /Try a fresh version of part/ }),
      ).not.toBeInTheDocument()
      expect(wayThrough()).toHaveTextContent(
        'When you are, take it in three parts:',
      )
      expect(wayThrough()).not.toHaveTextContent('part 1')
      expect(await rows()).toEqual([
        '○ Build: not passed yet',
        '○ Debug: not passed yet',
        '○ Explain: not passed yet',
      ])
      expect(
        screen.getByRole('region', { name: 'Explain it back' }),
      ).toHaveTextContent('Explain it back opens once your build passes.')
    })
  })
})

describe('your progress on a topic page', () => {
  beforeEach(() => {
    setFakeRunner()
    // The list is in the proofs part; a checkpoint ignores the address.
    openAt('prove-it')
  })

  /** "Nov 6", as the page writes a date. */
  const shortDate = (date: Date) =>
    date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

  const proofList = () =>
    screen.findByRole('list', { name: 'Your proof so far:' })

  it('lists which proof checks have passed, and when', async () => {
    renderTopic(fakeTopic(), fakeContent(), {
      loadAttempts: vi.fn((_topicId: string) =>
        Promise.resolve([...unlocked(fakeTopic()), passedCheck('build-hello')]),
      ),
    })
    const items = within(await proofList()).getAllByRole('listitem')
    expect(items.map((item) => item.textContent)).toEqual([
      `✓ Build: passed on ${shortDate(NOV_6)}`,
      '○ Debug: not passed yet',
      '○ Explain: not passed yet',
    ])
  })

  it('counts a check passed on this page straight away', async () => {
    setFakeRunner(fakeRunner({ check: allPassed('Greets') }))
    const topic = fakeTopic()
    render(
      <AuthProvider auth={fakeAuth(fakeUser())}>
        <EventsProvider client={fakeEventsClient()}>
          <MemoryRouter>
            <TopicView
              topic={topic}
              content={fakeContent(topic)}
              loadAttempts={vi.fn((_topicId: string) =>
                Promise.resolve(unlocked(topic)),
              )}
            />
          </MemoryRouter>
        </EventsProvider>
      </AuthProvider>,
    )
    expect(await proofList()).toHaveTextContent('Debug: not passed yet')

    const debug = screen.getByRole('region', {
      name: 'Debug: Fix the greeting',
    })
    await userEvent.click(within(debug).getByRole('button', { name: 'Check' }))
    await vi.waitFor(async () =>
      expect(await proofList()).toHaveTextContent(
        `Debug: passed on ${shortDate(new Date())}`,
      ),
    )
  })

  it('counts an explanation that passes straight away', async () => {
    vi.mocked(gradeExplanation).mockResolvedValue({
      status: 'graded',
      grading: {
        verdict: 'pass',
        rubric: [{ id: 'types', met: true }],
        questions: [],
      },
      ai_call_id: 'call-1',
      model: 'claude-haiku-5-5',
    })
    const topic = fakeTopic()
    render(
      <AuthProvider auth={fakeAuth(fakeUser())}>
        <EventsProvider client={fakeEventsClient()}>
          <MemoryRouter>
            <TopicView
              topic={topic}
              content={fakeContent(topic)}
              loadAttempts={vi.fn((_topicId: string) =>
                Promise.resolve(unlocked(topic)),
              )}
            />
          </MemoryRouter>
        </EventsProvider>
      </AuthProvider>,
    )
    expect(await proofList()).toHaveTextContent('Explain: not passed yet')

    await userEvent.type(
      screen.getByLabelText('Your explanation'),
      '"5" is text; 5 is a number.',
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'Check my explanation' }),
    )
    await vi.waitFor(async () =>
      expect(await proofList()).toHaveTextContent(
        `Explain: passed on ${shortDate(new Date())}`,
      ),
    )
  })

  it("counts a fresh version as the checkpoint's build", async () => {
    const content = fakeCheckpointContent()
    renderTopic(content.topic, content, {
      loadAttempts: vi.fn((_topicId: string) =>
        Promise.resolve([
          ...unlocked(content.topic),
          passedCheck('build-fuel', 'py.m1.checkpoint'),
        ]),
      ),
    })
    expect(await proofList()).toHaveTextContent(
      `Build: passed on ${shortDate(NOV_6)}`,
    )
  })

  it('shows no progress to a signed-out visitor', () => {
    const { loadAttempts } = renderTopic(fakeTopic(), fakeContent(), {
      signedIn: false,
    })
    expect(screen.queryByText('Your proof so far:')).not.toBeInTheDocument()
    expect(loadAttempts).not.toHaveBeenCalled()
  })

  it("says so when the progress can't load, and can try again", async () => {
    const loadAttempts = vi.fn((_topicId: string) =>
      Promise.resolve(unlocked(fakeTopic())),
    )
    loadAttempts.mockRejectedValueOnce(new Error('Failed to fetch'))
    renderTopic(fakeTopic(), fakeContent(), { loadAttempts })

    await userEvent.click(
      await screen.findByRole('button', { name: 'Try again' }),
    )
    expect(await proofList()).toBeInTheDocument()
  })
})

describe('topic states and gating', () => {
  beforeEach(() => {
    setFakeRunner()
  })

  const stateLine = () => screen.findByTestId('topic-state')
  const lockedNotice = () =>
    screen.findByRole('complementary', { name: 'Locked' })

  it('locks a topic until what it builds on is learned: lesson only', async () => {
    // Nothing learned yet, so the prerequisite isn't either.
    renderTopic(fakeTopic(), fakeContent(), {
      loadAttempts: vi.fn((_topicId: string) => Promise.resolve<Attempt[]>([])),
    })
    const notice = await lockedNotice()
    expect(notice).toHaveTextContent(/opens once you've learned/)
    expect(
      within(notice).getByRole('link', { name: 'Programs and print' }),
    ).toHaveAttribute('href', '/topic/py.programs-and-print')
    expect(await stateLine()).toHaveTextContent('Locked')

    expect(screen.getByRole('region', { name: 'Learn' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Practice' })).toBeNull()
    expect(screen.queryByRole('region', { name: 'Prove it' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Prove it now' })).toBeNull()
  })

  it('is Available once what it builds on is learned, and offers Prove it now', async () => {
    renderTopic()
    expect(await stateLine()).toHaveTextContent('Available')
    expect(screen.getByRole('region', { name: 'Learn' })).toBeInTheDocument()

    // Prove it now opens the last part, the proofs, with focus on them.
    await userEvent.click(screen.getByRole('button', { name: 'Prove it now' }))
    expect(screen.queryByRole('region', { name: 'Learn' })).toBeNull()
    expect(screen.queryByRole('region', { name: 'Practice' })).toBeNull()
    expect(screen.getByRole('region', { name: 'Prove it' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Prove it' })).toHaveFocus()
    expect(screen.queryByRole('button', { name: 'Prove it now' })).toBeNull()

    // The lesson and practice are still a click away.
    await userEvent.click(
      screen.getByRole('button', { name: /Part 2: Practice/ }),
    )
    expect(screen.getByRole('region', { name: 'Practice' })).toBeInTheDocument()
  })

  it('is In progress once started, with no shortcut offered', async () => {
    const topic = fakeTopic()
    renderTopic(topic, fakeContent(topic), {
      loadAttempts: vi.fn((_topicId: string) =>
        Promise.resolve([...unlocked(topic), passedCheck('build-hello')]),
      ),
    })
    expect(await stateLine()).toHaveTextContent('In progress')
    expect(screen.queryByRole('button', { name: 'Prove it now' })).toBeNull()
  })

  it('says when, once all three checks have passed', async () => {
    const topic = fakeTopic()
    renderTopic(topic, fakeContent(topic), {
      loadAttempts: vi.fn((_topicId: string) =>
        Promise.resolve([
          ...unlocked(topic),
          passedCheck('build-hello'),
          passedCheck('debug-hello'),
          explainPassed(),
        ]),
      ),
    })
    expect(await stateLine()).toHaveTextContent('Learned on Nov 6')
  })

  it('locks a checkpoint the same way', async () => {
    const content = fakeCheckpointContent()
    renderTopic(content.topic, content, {
      loadAttempts: vi.fn((_topicId: string) => Promise.resolve<Attempt[]>([])),
    })
    const notice = await lockedNotice()
    expect(notice).toHaveTextContent(/This checkpoint opens once/)
    expect(
      within(notice).getByRole('link', { name: 'Arithmetic' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('region', { name: 'About this checkpoint' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Prove it' })).toBeNull()
    expect(
      screen.queryByRole('region', { name: 'Stuck? Try it in steps' }),
    ).toBeNull()
  })

  it("doesn't gate a signed-out visitor, whose progress it can't know", async () => {
    renderTopic(fakeTopic(), fakeContent(), { signedIn: false })
    expect(screen.queryByTestId('topic-state')).toBeNull()
    const parts = within(screen.getByRole('list', { name: 'Parts' }))
    expect(
      parts.getByRole('link', { name: 'Part 2 · Practice' }),
    ).toBeInTheDocument()
    await userEvent.click(
      parts.getByRole('link', { name: 'Part 3 · Prove it' }),
    )
    expect(screen.getByRole('region', { name: 'Prove it' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Prove it now' })).toBeNull()
  })
})

describe('your place on a long topic', () => {
  beforeEach(() => {
    setFakeRunner()
  })

  /** An answer to a recall question, as the server would send it back. */
  function answered(
    item: string,
    correct: boolean,
    topicId = 'py.values-and-types',
  ): Attempt {
    return {
      id: `answer-${topicId}-${item}-${correct}`,
      type: 'answer',
      topic_id: topicId,
      item_id: item,
      correct,
      occurred_at: NOV_6.toISOString(),
    }
  }

  const outline = () =>
    screen.getByRole('navigation', { name: 'Your place in this topic' })

  it('lists the lesson, every practice item with its state, and the proof checks', async () => {
    renderTopic(fakeTopic(), fakeContent(), {
      loadAttempts: vi.fn((_topicId: string) =>
        Promise.resolve([
          ...unlocked(fakeTopic()),
          passedCheck('example-hello'),
          answered('mcq-print', true),
          answered('predict-print', false),
        ]),
      ),
    })
    const nav = outline()
    expect(await within(nav).findByText(/2 of 5 done/)).toBeInTheDocument()
    // Each item is a link to its card, named with its state (F9: words,
    // not only a color).
    expect(
      within(nav).getByRole('link', { name: 'Practice 1: Done ✓' }),
    ).toHaveAttribute('href', '#place-item-py.values-and-types-example-hello')
    expect(
      within(nav).getByRole('link', {
        name: 'Practice 3: Tried, not right yet',
      }),
    ).toBeInTheDocument()
    expect(
      within(nav).getByRole('link', { name: 'Practice 4: not done yet' }),
    ).toBeInTheDocument()
    expect(
      within(nav).getByRole('link', { name: 'Next not done: Practice 3' }),
    ).toHaveAttribute('href', '#place-item-py.values-and-types-predict-print')
    // The lesson's parts and the proof checks are places too, and a link to
    // one opens its part (ADR-0025).
    const lesson = within(nav).getByRole('link', { name: 'The lesson' })
    expect(lesson).toHaveAttribute('href', '#place-lesson-1')
    await userEvent.click(lesson)
    expect(document.getElementById('place-lesson-1')).toBeInTheDocument()
    expect(document.getElementById('place-recap')).toBeInTheDocument()
    expect(window.location.hash).toBe('#place-lesson-1')
    const build = within(nav).getByRole('link', {
      name: 'Build: not passed yet',
    })
    expect(build).toHaveAttribute('href', '#place-prove-build')
    await userEvent.click(build)
    expect(document.getElementById('place-prove-build')).toBeInTheDocument()
    expect(document.getElementById('place-lesson-1')).toBeNull()
  })

  it('shows the places without states to a signed-out visitor', () => {
    renderTopic(fakeTopic(), fakeContent(), { signedIn: false })
    const nav = outline()
    expect(within(nav).queryByText(/of 5 done/)).toBeNull()
    expect(
      within(nav).getByRole('link', { name: 'Practice 2: not done yet' }),
    ).toBeInTheDocument()
    expect(within(nav).queryByText(/Next not done/)).toBeNull()
  })

  it('folds away an item already got right, until asked, and marks it done', async () => {
    renderTopic(fakeTopic(), fakeContent(), {
      loadAttempts: vi.fn((_topicId: string) =>
        Promise.resolve([
          ...unlocked(fakeTopic()),
          answered('mcq-print', true),
          answered('predict-print', false),
        ]),
      ),
      // A link to the item shows it, done or not.
      at: 'place-item-py.values-and-types-mcq-print',
    })
    const quick = screen.getByRole('region', { name: 'Quick check' })
    expect(
      await within(quick).findByText('Practice 2 of 5 · Done ✓'),
    ).toBeInTheDocument()
    expect(within(quick).queryByRole('radio')).toBeNull()
    await userEvent.click(
      within(quick).getByRole('button', { name: 'Show it again' }),
    )
    expect(within(quick).getAllByRole('radio').length).toBeGreaterThan(0)
    // An item only tried stays open.
    await userEvent.click(
      squares().getByRole('link', {
        name: 'Practice 3: Tried, not right yet',
      }),
    )
    const predict = screen.getByRole('region', { name: 'Predict the output' })
    expect(
      within(predict).getByRole('button', { name: 'Fairly sure' }),
    ).toBeInTheDocument()
  })

  it('marks an item done as soon as it is answered right, and keeps it open', async () => {
    const topic = fakeTopic()
    openAt('practice')
    render(
      <AuthProvider auth={fakeAuth(fakeUser())}>
        <EventsProvider client={fakeEventsClient()}>
          <MemoryRouter>
            <TopicView
              topic={topic}
              content={fakeContent(topic)}
              loadAttempts={vi.fn((_topicId: string) =>
                Promise.resolve(unlocked(topic)),
              )}
            />
          </MemoryRouter>
        </EventsProvider>
      </AuthProvider>,
    )
    const nav = outline()
    expect(await within(nav).findByText(/0 of 5 done/)).toBeInTheDocument()
    await userEvent.click(
      squares().getByRole('link', { name: 'Practice 2: not done yet' }),
    )
    const quick = screen.getByRole('region', { name: 'Quick check' })
    await userEvent.click(within(quick).getByRole('radio', { name: 'Hi' }))
    await userEvent.click(
      within(quick).getByRole('button', { name: 'Fairly sure' }),
    )
    expect(
      await within(quick).findByText('Practice 2 of 5 · Done ✓'),
    ).toBeInTheDocument()
    expect(within(quick).getAllByRole('radio').length).toBeGreaterThan(0)
    expect(within(nav).getByText(/1 of 5 done/)).toBeInTheDocument()
    expect(
      within(nav).getByRole('link', { name: 'Next not done: Practice 1' }),
    ).toBeInTheDocument()
  })

  it('offers to continue where the last visit stopped', () => {
    localStorage.setItem(
      'place:py.values-and-types',
      'place-item-py.values-and-types-fill-hello',
    )
    renderTopic()
    expect(
      within(outline()).getByRole('link', {
        name: 'Continue where you left off: Practice 4',
      }),
    ).toHaveAttribute('href', '#place-item-py.values-and-types-fill-hello')
  })

  it('offers nothing to continue on a first visit', () => {
    renderTopic()
    expect(
      within(outline()).queryByText(/Continue where you left off/),
    ).toBeNull()
  })
})

describe('a topic in parts (ADR-0025)', () => {
  beforeEach(() => {
    setFakeRunner()
  })

  const parts = () => within(screen.getByRole('list', { name: 'Parts' }))
  const stateLine = () => screen.findByTestId('topic-state')

  /** Every item of the fake topic's practice, got right. */
  const practiceDone = () =>
    fakeTopic().practice.map((item) => passedCheck(item))

  it('shows one part at a time, with its number and time, and moves between them', async () => {
    renderTopic()
    expect(await stateLine()).toHaveTextContent('Available')
    const learn = screen.getByRole('region', { name: 'Learn' })
    expect(learn).toHaveTextContent('Part 1 of 3 · about 10 min')
    expect(screen.queryByRole('region', { name: 'Practice' })).toBeNull()

    await userEvent.click(
      screen.getByRole('button', { name: 'Next: Part 2, Practice' }),
    )
    const practice = screen.getByRole('region', { name: 'Practice' })
    expect(practice).toHaveTextContent(/Part 2 of 3 · about \d+ min/)
    expect(screen.queryByRole('region', { name: 'Learn' })).toBeNull()
    // Moving on from the lesson suggests a break first, with focus on it.
    expect(
      screen.getByRole('complementary', { name: 'A short break' }),
    ).toHaveFocus()
    // The address says where, so a reload or a shared link opens it here.
    expect(window.location.hash).toBe('#practice')
    expect(localStorage.getItem('part:py.values-and-types')).toBe('practice-1')

    await userEvent.click(screen.getByRole('button', { name: 'Part 1: Learn' }))
    expect(screen.getByRole('region', { name: 'Learn' })).toBeInTheDocument()
    // The last part has nothing after it.
    await userEvent.click(parts().getByRole('link', { name: /Part 3/ }))
    expect(screen.queryByRole('button', { name: /^Next/ })).toBeNull()
  })

  it('opens at the first part not done, and marks what is done', async () => {
    const topic = fakeTopic()
    renderTopic(topic, fakeContent(topic), {
      loadAttempts: vi.fn((_topicId: string) =>
        Promise.resolve([...unlocked(topic), ...practiceDone()]),
      ),
    })
    expect(
      await screen.findByRole('region', { name: 'Prove it' }),
    ).toBeInTheDocument()
    expect(
      parts().getByRole('link', { name: 'Part 1 · Learn: done' }),
    ).toBeInTheDocument()
    expect(
      parts().getByRole('link', { name: 'Part 2 · Practice: done' }),
    ).toBeInTheDocument()
    expect(
      parts().getByRole('link', { name: 'Part 3 · Prove it: not done yet' }),
    ).toHaveAttribute('aria-current', 'step')
  })

  it('opens at the part last viewed on this device, while it is not done', async () => {
    localStorage.setItem('part:py.values-and-types', 'prove')
    renderTopic()
    expect(
      await screen.findByRole('region', { name: 'Prove it' }),
    ).toBeInTheDocument()
  })

  it('skips the part last viewed once it is done', async () => {
    localStorage.setItem('part:py.values-and-types', 'practice-1')
    const topic = fakeTopic()
    renderTopic(topic, fakeContent(topic), {
      loadAttempts: vi.fn((_topicId: string) =>
        Promise.resolve([...unlocked(topic), ...practiceDone()]),
      ),
    })
    expect(
      await screen.findByRole('region', { name: 'Prove it' }),
    ).toBeInTheDocument()
  })

  it('never moves on by itself when the learner finishes a part', async () => {
    localStorage.setItem('part:py.values-and-types', 'practice-1')
    const topic = fakeTopic()
    const allButOne = practiceDone().filter(
      (attempt) => attempt.item_id !== 'mcq-print',
    )
    render(
      <AuthProvider auth={fakeAuth(fakeUser())}>
        <EventsProvider client={fakeEventsClient()}>
          <MemoryRouter>
            <TopicView
              topic={topic}
              content={fakeContent(topic)}
              loadAttempts={vi.fn((_topicId: string) =>
                Promise.resolve([...unlocked(topic), ...allButOne]),
              )}
            />
          </MemoryRouter>
        </EventsProvider>
      </AuthProvider>,
    )
    const done = await parts().findByRole('link', {
      name: 'Part 2 · Practice: not done yet',
    })
    const quick = screen.getByRole('region', { name: 'Quick check' })
    await userEvent.click(within(quick).getByRole('radio', { name: 'Hi' }))
    await userEvent.click(
      within(quick).getByRole('button', { name: 'Fairly sure' }),
    )
    await vi.waitFor(() =>
      expect(done).toHaveAccessibleName('Part 2 · Practice: done'),
    )
    expect(screen.getByRole('region', { name: 'Practice' })).toBeInTheDocument()
  })

  it('opens the part a link points into', async () => {
    renderTopic(fakeTopic(), fakeContent(), { at: 'place-recap' })
    expect(screen.getByRole('region', { name: 'Learn' })).toBeInTheDocument()
    expect(document.getElementById('place-recap')).toBeInTheDocument()
    cleanup()

    renderTopic(fakeTopic(), fakeContent(), {
      at: 'place-item-py.values-and-types-fill-hello',
    })
    expect(screen.getByRole('region', { name: 'Practice' })).toBeInTheDocument()

    // A link followed later, from the lesson's own text, say.
    act(() => {
      window.history.replaceState(null, '', '#place-prove-explain')
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    })
    expect(screen.getByRole('region', { name: 'Prove it' })).toBeInTheDocument()
  })

  it("cuts a long topic's practice into parts, numbered across the ladder", async () => {
    const content = fakeLongContent()
    renderTopic(content.topic, content, { at: 'practice-3' })
    // Once the progress is known, so the parts are marked.
    await stateLine()
    const part = screen.getByRole('region', {
      name: 'Practice: 5 questions and fill in the gaps',
    })
    expect(part).toHaveTextContent('Part 4 of 6 · about 30 min')
    expect(within(part).getByText('Practice 21 of 28')).toBeInTheDocument()
    expect(
      parts()
        .getAllByRole('link', { name: /^Part \d/ })
        .map((link) => link.textContent),
    ).toEqual([
      '○ Part 1 · Learn: not done yet',
      '○ Part 2 · Practice: Worked example: not done yet',
      '○ Part 3 · Practice: 19 questions: not done yet',
      '▸ ○ Part 4 · Practice: 5 questions and fill in the gaps: not done yet',
      '○ Part 5 · Practice: Write it and 1 question: not done yet',
      '○ Part 6 · Prove it: not done yet',
    ])
    // Each part's items are in the outline, numbered across the ladder.
    expect(
      screen.getByRole('link', { name: 'Practice 28: not done yet' }),
    ).toHaveAttribute('href', '#place-item-py.values-and-types-q-25')
  })

  it('has no parts on a Locked topic, which shows its lesson only', async () => {
    renderTopic(fakeTopic(), fakeContent(), {
      loadAttempts: vi.fn((_topicId: string) => Promise.resolve<Attempt[]>([])),
      at: 'prove-it',
    })
    await screen.findByRole('complementary', { name: 'Locked' })
    expect(screen.getByRole('region', { name: 'Learn' })).toBeInTheDocument()
    expect(
      screen.queryByRole('navigation', { name: 'Parts of this topic' }),
    ).toBeNull()
    expect(screen.queryByText(/Part 1 of/)).toBeNull()
  })

  describe('a short break between parts', () => {
    const breakCard = () =>
      screen.queryByRole('complementary', { name: 'A short break' })

    it('is suggested on moving on from a finished part, and never blocks the next', async () => {
      const topic = fakeTopic()
      renderTopic(topic, fakeContent(topic), {
        loadAttempts: vi.fn((_topicId: string) =>
          Promise.resolve([...unlocked(topic), ...practiceDone()]),
        ),
        at: 'practice',
      })
      await stateLine()
      await userEvent.click(
        screen.getByRole('button', { name: 'Next: Part 3, Prove it' }),
      )
      expect(breakCard()).toHaveTextContent('Practice: done.')
      expect(breakCard()).toHaveFocus()
      // The proofs are right there under it.
      expect(
        screen.getByRole('region', { name: 'Prove it' }),
      ).toBeInTheDocument()
      await userEvent.click(
        screen.getByRole('button', { name: 'Skip the break' }),
      )
      expect(breakCard()).toBeNull()
    })

    it("isn't suggested on moving on from a part that isn't finished", async () => {
      renderTopic(fakeTopic(), fakeContent(), { at: 'practice' })
      await stateLine()
      await userEvent.click(
        screen.getByRole('button', { name: 'Next: Part 3, Prove it' }),
      )
      expect(breakCard()).toBeNull()
      expect(screen.getByRole('heading', { name: 'Prove it' })).toHaveFocus()
    })

    it('goes away when the learner jumps elsewhere', async () => {
      renderTopic()
      await stateLine()
      await userEvent.click(
        screen.getByRole('button', { name: 'Next: Part 2, Practice' }),
      )
      expect(breakCard()).toBeInTheDocument()
      await userEvent.click(parts().getByRole('link', { name: /Part 3/ }))
      expect(breakCard()).toBeNull()
    })
  })

  it('leaves a checkpoint whole', () => {
    const content = fakeCheckpointContent()
    renderTopic(content.topic, content)
    expect(screen.getByRole('region', { name: 'Prove it' })).toBeInTheDocument()
    expect(
      screen.queryByRole('navigation', { name: 'Parts of this topic' }),
    ).toBeNull()
  })
})

describe('"Check what you know", before the practice', () => {
  beforeEach(() => {
    setFakeRunner()
  })

  /**
   * A topic with three skills, a question on each (all answered "Hi"), and
   * a fill-in on skill a and a write on skill b.
   */
  function skilledContent(): TopicContent {
    const topic = fakeTopic({
      practice: ['example-hello', 'q-a', 'q-b', 'q-c', 'fill-a', 'write-b'],
      skills: ['a', 'b', 'c'].map((id) => ({ id, description: id })),
    })
    const base = fakeContent(topic)
    return {
      ...base,
      recall: Object.fromEntries(
        ['a', 'b', 'c'].map((skill) => [
          `q-${skill}`,
          { ...MCQ, id: `q-${skill}`, skills: [skill] },
        ]),
      ),
      exercises: {
        ...base.exercises,
        'fill-a': fakeExercise({
          id: 'fill-a',
          stage: 'fill_in',
          title: 'Fill a',
          skills: ['a'],
        }),
        'write-b': fakeExercise({
          id: 'write-b',
          stage: 'write',
          title: 'Write b',
          skills: ['b'],
        }),
      },
    }
  }

  /** A saved quick-check answer. */
  function quickAnswer(item: string, correct: boolean): Attempt {
    return {
      id: `quick-${item}`,
      type: 'answer',
      topic_id: 'py.values-and-types',
      item_id: item,
      correct,
      occurred_at: NOV_6.toISOString(),
      context: 'practice',
      quick_check: true,
    }
  }

  async function answer(question: HTMLElement, choice: string) {
    await userEvent.click(within(question).getByRole('radio', { name: choice }))
    await userEvent.click(
      within(question).getByRole('button', { name: 'Fairly sure' }),
    )
  }

  it('asks a question per skill, saves the answers as practice, and makes what you knew optional', async () => {
    const content = skilledContent()
    const client = fakeEventsClient()
    // The whole list, where optional practice is folded away.
    showAllQuestions()
    openAt('practice')
    render(
      <AuthProvider auth={fakeAuth(fakeUser())}>
        <EventsProvider client={client}>
          <MemoryRouter>
            <TopicView
              topic={content.topic}
              content={content}
              loadAttempts={vi.fn((_topicId: string) =>
                Promise.resolve(unlocked(content.topic)),
              )}
            />
          </MemoryRouter>
        </EventsProvider>
      </AuthProvider>,
    )
    const offer = await screen.findByRole('complementary', {
      name: 'Check what you know',
    })
    expect(offer).toHaveTextContent('3 quick questions')
    await userEvent.click(
      within(offer).getByRole('button', { name: 'Check what you know' }),
    )
    // The quick check takes the practice's place until it's done.
    expect(screen.queryByRole('region', { name: 'Practice' })).toBeNull()
    expect(
      screen.getByRole('heading', { name: 'Check what you know' }),
    ).toHaveFocus()
    const questions = screen.getAllByRole('region', { name: 'Quick check' })
    expect(questions).toHaveLength(3)
    await answer(questions[0]!, 'Hi')
    await answer(questions[1]!, '"Hi"')
    await answer(questions[2]!, 'Hi')
    expect(
      within(
        screen.getByRole('region', { name: 'Check what you know' }),
      ).getByText(/^You got 2 of 3 right\./),
    ).toHaveTextContent('The proofs at the end are still required.')

    // Saved as ordinary practice answers, marked as the quick check's.
    await vi.waitFor(() => {
      const sent = client.send.mock.calls.flatMap(([rows]) => rows)
      expect(sent).toContainEqual(
        expect.objectContaining({
          type: 'answer',
          item_id: 'q-a',
          context: 'practice',
          correct: true,
          data: expect.objectContaining({ quick_check: true }),
        }),
      )
    })

    await userEvent.click(
      screen.getByRole('button', { name: 'Back to the practice' }),
    )
    const practice = screen.getByRole('region', { name: 'Practice' })
    // Skill a was shown, so its fill-in is optional; skill b wasn't.
    expect(
      within(practice).getByText(/Practice 5 of 6 · Optional/),
    ).toBeInTheDocument()
    expect(
      within(practice).queryByText(/Practice 6 of 6 · Optional/),
    ).toBeNull()
    expect(
      screen.getByRole('link', {
        name: 'Practice 5: optional, from your quick check',
      }),
    ).toBeInTheDocument()
    // Taken, so it isn't offered again; the proofs are still to do.
    expect(
      screen.queryByRole('complementary', { name: 'Check what you know' }),
    ).toBeNull()
    expect(screen.getByTestId('topic-state')).toHaveTextContent('In progress')
  })

  it('reads what was shown from the saved answers on a later visit', async () => {
    const content = skilledContent()
    showAllQuestions()
    renderTopic(content.topic, content, {
      loadAttempts: vi.fn((_topicId: string) =>
        Promise.resolve([
          ...unlocked(content.topic),
          quickAnswer('q-b', true),
          quickAnswer('q-a', false),
        ]),
      ),
      at: 'practice',
    })
    expect(
      await screen.findByText(/Practice 6 of 6 · Optional/),
    ).toBeInTheDocument()
    expect(screen.queryByText(/Practice 5 of 6 · Optional/)).toBeNull()
    expect(
      screen.queryByRole('complementary', { name: 'Check what you know' }),
    ).toBeNull()
  })

  it('passes over optional practice when one item shows at a time', async () => {
    const content = skilledContent()
    renderTopic(content.topic, content, {
      loadAttempts: vi.fn((_topicId: string) =>
        Promise.resolve([
          ...unlocked(content.topic),
          passedCheck('example-hello'),
          quickAnswer('q-b', true),
          quickAnswer('q-a', true),
          quickAnswer('q-c', true),
        ]),
      ),
      at: 'practice',
    })
    // Every skill was shown, so both exercises are optional: nothing is
    // left to do, and the part opens at its end.
    const end = await screen.findByRole('region', { name: 'Part done' })
    expect(end).toHaveTextContent("You've got 3 of 5 right.")
    expect(end).toHaveTextContent('2 more are optional, from your quick check.')
    // An optional item can still be opened, and says why it's optional.
    await userEvent.click(
      squares().getByRole('link', {
        name: 'Practice 5: optional, from your quick check',
      }),
    )
    const practice = screen.getByRole('region', { name: 'Practice' })
    expect(itemHeadings(practice)).toEqual(['Fill in the gaps: Fill a'])
    expect(practice).toHaveTextContent(
      'Optional: you seem to know this, from your quick check.',
    )
  })

  it("isn't offered without three quick questions, or to a signed-out visitor", async () => {
    renderTopic(fakeTopic(), fakeContent(), { at: 'practice' })
    await screen.findByTestId('topic-state')
    expect(
      screen.queryByRole('complementary', { name: 'Check what you know' }),
    ).toBeNull()
    cleanup()
    const content = skilledContent()
    renderTopic(content.topic, content, { signedIn: false, at: 'practice' })
    expect(
      screen.queryByRole('complementary', { name: 'Check what you know' }),
    ).toBeNull()
  })
})

describe('the goals at the top of a topic', () => {
  beforeEach(() => {
    setFakeRunner()
  })

  const goals = () => screen.getByRole('list', { name: 'Goals of this topic' })
  /** The <details> the goals fold into. */
  const fold = () => goals().closest('details')!

  it("says what you'll be able to do, unticked until the topic is proven", async () => {
    renderTopic()
    await screen.findByTestId('topic-state')
    expect(screen.getByText("You'll be able to…")).toBeInTheDocument()
    expect(within(goals()).getByRole('listitem')).toHaveTextContent(
      'Use type() to check a value. (not proven yet)',
    )
    expect(
      screen.getByText(/ticked once you pass all three proofs/),
    ).toBeInTheDocument()
    // Open with the lesson…
    expect(fold()).toHaveAttribute('open')
    // …and folded on the other parts, a click away.
    await userEvent.click(
      within(screen.getByRole('list', { name: 'Parts' })).getByRole('link', {
        name: /Part 2/,
      }),
    )
    expect(fold()).not.toHaveAttribute('open')
  })

  it('ticks every goal once all three proofs have passed', async () => {
    const topic = fakeTopic()
    renderTopic(topic, fakeContent(topic), {
      loadAttempts: vi.fn((_topicId: string) =>
        Promise.resolve([
          ...unlocked(topic),
          passedCheck('build-hello'),
          passedCheck('debug-hello'),
          explainPassed(),
        ]),
      ),
    })
    expect(await screen.findByText('You can now…')).toBeInTheDocument()
    expect(within(goals()).getByRole('listitem')).toHaveTextContent(
      'Use type() to check a value. (proven)',
    )
    expect(
      screen.getByText('Ticked on Nov 6, when you passed all three proofs.'),
    ).toBeInTheDocument()
  })

  it("doesn't tick them for two proofs out of three", async () => {
    const topic = fakeTopic()
    renderTopic(topic, fakeContent(topic), {
      loadAttempts: vi.fn((_topicId: string) =>
        Promise.resolve([
          ...unlocked(topic),
          passedCheck('build-hello'),
          passedCheck('debug-hello'),
        ]),
      ),
    })
    expect(await screen.findByTestId('topic-state')).toHaveTextContent(
      'In progress',
    )
    expect(within(goals()).getByRole('listitem')).toHaveTextContent(
      '(not proven yet)',
    )
  })
})

describe('topics from other tracks', () => {
  beforeEach(() => {
    setFakeRunner()
  })
  const nothingLearned = () =>
    vi.fn((_topicId: string) => Promise.resolve<Attempt[]>([]))
  /** Every proof check of a real topic, passed. */
  const learnedTopic = (id: string) => {
    const topic = getTopic(id)!
    return [
      passedCheck(topic.prove.build ?? '', id),
      passedCheck(topic.prove.debug ?? '', id),
      explainPassed(id),
    ]
  }

  it('says how far a Locked topic is, where to start, and where the list is', async () => {
    const topic = getTopic('fin.money.compounding')!
    renderTopic(topic, fakeContent(topic), { loadAttempts: nothingLearned() })
    const notice = await screen.findByRole('complementary', { name: 'Locked' })
    expect(notice).toHaveTextContent(/24 topics to go before this one/)
    expect(
      within(notice).getByRole('link', { name: 'Programs and print' }),
    ).toHaveAttribute('href', '/topic/py.programs-and-print?for=finance')
    expect(notice).toHaveTextContent('(Python Foundations, Module 1)')
    expect(
      within(notice).getByRole('link', {
        name: 'See everything Module 1 needs from other tracks',
      }),
    ).toHaveAttribute('href', '/map/finance#foundations-fin.m1')
  })

  it('says which track sent the learner, how far along its list they are, and the way back', async () => {
    const topic = getTopic('py.values-and-types')!
    renderTopic(topic, fakeContent(topic), {
      path: '/topic/py.values-and-types?for=finance',
      loadAttempts: vi.fn((_topicId: string) =>
        Promise.resolve(learnedTopic('py.programs-and-print')),
      ),
    })
    const note = await screen.findByRole('complementary', {
      name: 'For Finance and Markets',
    })
    expect(note).toHaveTextContent(
      /this is 2 of the 32 topics its Module 1 builds on/,
    )
    expect(
      await within(note).findByText(/you've learned 1 of them/),
    ).toBeInTheDocument()
    expect(
      within(note).getByRole('link', {
        name: 'Back to the list on the Finance and Markets map',
      }),
    ).toHaveAttribute('href', '/map/finance#foundations-fin.m1')
  })

  it('offers the next on the list once this one is learned', async () => {
    const topic = getTopic('py.programs-and-print')!
    renderTopic(topic, fakeContent(topic), {
      path: '/topic/py.programs-and-print?for=finance',
      loadAttempts: vi.fn((_topicId: string) =>
        Promise.resolve(learnedTopic('py.programs-and-print')),
      ),
    })
    const note = await screen.findByRole('complementary', {
      name: 'For Finance and Markets',
    })
    expect(
      await within(note).findByRole('link', {
        name: 'Next on the list: Values and types',
      }),
    ).toHaveAttribute('href', '/topic/py.values-and-types?for=finance')
  })

  it('says nothing of the kind without a track, or for one that does not need it', async () => {
    const topic = getTopic('py.values-and-types')!
    renderTopic(topic, fakeContent(topic), {
      path: '/topic/py.values-and-types?for=python-foundations',
    })
    await screen.findByTestId('topic-state')
    expect(screen.queryByRole('complementary', { name: /^For / })).toBeNull()
  })
})

// Every fixture here is dated Nov 6, 2026, and a topic proved that day has a
// review due a few days later. These tests aren't about reviews, so they run
// at the end of that day, whatever day it really is (as progress.test does).
// Only Date is faked: the timers that waitFor and userEvent rely on stay real.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 10, 6, 23))
  return () => vi.useRealTimers()
})

// The page reads and writes the address's "#…" (ADR-0025), so each test
// starts from a plain one.
beforeEach(() => {
  window.history.replaceState(null, '', '/')
})

describe('the moment a topic is proven (ADR-0030)', () => {
  beforeEach(() => {
    setFakeRunner()
    openAt('prove-it')
  })

  const moment = () => screen.queryByRole('region', { name: /You've proven/ })

  it('shows when the last proof passes on the page: what it earned, and what is next', async () => {
    setFakeRunner(fakeRunner({ check: allPassed('Greets') }))
    const topic = fakeTopic()
    render(
      <AuthProvider auth={fakeAuth(fakeUser())}>
        <EventsProvider client={fakeEventsClient()}>
          <MemoryRouter>
            <TopicView
              topic={topic}
              content={fakeContent(topic)}
              loadAttempts={vi.fn((_topicId: string) =>
                Promise.resolve([
                  ...unlocked(topic),
                  passedCheck('build-hello'),
                  explainPassed(),
                ]),
              )}
            />
          </MemoryRouter>
        </EventsProvider>
      </AuthProvider>,
    )
    await screen.findByRole('list', { name: 'Your proof so far:' })
    expect(moment()).not.toBeInTheDocument()

    const debug = screen.getByRole('region', {
      name: 'Debug: Fix the greeting',
    })
    await userEvent.click(within(debug).getByRole('button', { name: 'Check' }))
    const heading = await screen.findByRole('heading', {
      name: /You've proven Values and types/,
    })
    // Focus moves to it, for keyboards and screen readers.
    expect(heading).toHaveFocus()
    const section = moment()!
    expect(section).toHaveTextContent('Topic proven')
    // The module's count, with this topic in it, and a bar that shows it.
    expect(section).toHaveTextContent(
      /\d+ of \d+ topics proven in Module 1, First programs/,
    )
    expect(within(section).getByTestId('module-bar')).toBeInTheDocument()
    expect(section).toHaveTextContent(
      /its first review comes (tomorrow|in \d+ days)/,
    )
    // The goals unfold, ticked.
    expect(screen.getByText('You can now…').closest('details')).toHaveAttribute(
      'open',
    )
    // And it ends on a question about what comes next.
    expect(
      await within(section).findByRole(
        'region',
        { name: /One question before you go|One to sleep on/ },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument()
  })

  it("isn't shown on a later visit to a topic already proven", async () => {
    const topic = fakeTopic()
    renderTopic(topic, fakeContent(topic), {
      loadAttempts: vi.fn((_topicId: string) =>
        Promise.resolve([
          ...unlocked(topic),
          passedCheck('build-hello'),
          passedCheck('debug-hello'),
          explainPassed(),
        ]),
      ),
    })
    expect(await screen.findByText('You can now…')).toBeInTheDocument()
    expect(moment()).not.toBeInTheDocument()
  })
})

describe('stopping part-way through a topic (ADR-0030)', () => {
  beforeEach(() => {
    setFakeRunner()
  })

  it('offers the next unanswered question to sleep on, folded until asked', async () => {
    renderTopic()
    await screen.findByTestId('topic-state')
    expect(
      screen.queryByRole('region', { name: 'One to sleep on' }),
    ).not.toBeInTheDocument()
    await userEvent.click(screen.getByText('Stopping here for today?'))
    const card = await screen.findByRole('region', { name: 'One to sleep on' })
    expect(card).toHaveTextContent('The next thing waiting in Values and types')
    expect(within(card).queryByRole('textbox')).not.toBeInTheDocument()
  })

  it("isn't offered to a signed-out visitor, whose answers aren't saved", () => {
    renderTopic(fakeTopic(), fakeContent(), { signedIn: false })
    expect(
      screen.queryByText('Stopping here for today?'),
    ).not.toBeInTheDocument()
  })

  it("shows a guess about the topic's goal at the start of its lesson, until put away", async () => {
    localStorage.setItem(
      'guess:py.values-and-types',
      JSON.stringify({
        question: 'How would you check a value?',
        guess: 'Print it and look',
        at: '2026-11-20T18:00:00.000Z',
        source: 'goal',
      }),
    )
    renderTopic()
    const note = await screen.findByRole('complementary', {
      name: 'Your guess from last time',
    })
    expect(note).toHaveTextContent('You guessed: Print it and look')
    await userEvent.click(
      within(note).getByRole('button', { name: 'Put it away' }),
    )
    expect(note).not.toBeInTheDocument()
    expect(localStorage.getItem('guess:py.values-and-types')).toBeNull()
  })
})

describe('how hard a topic has been, in its practice (ADR-0030)', () => {
  beforeEach(() => {
    setFakeRunner()
  })

  /** First tries at eight quick questions here, `right` of them right. */
  const tries = (right: number): Attempt[] =>
    Array.from({ length: 8 }, (_, index) => ({
      id: `try-${index}`,
      type: 'answer' as const,
      topic_id: 'py.values-and-types',
      item_id: `asked-${index}`,
      correct: index < right,
      occurred_at: NOV_6.toISOString(),
      context: 'practice' as const,
    }))
  const note = () =>
    screen.findByRole('complementary', { name: 'How hard this topic has been' })

  it('points to the proofs when every first try has been right', async () => {
    const topic = fakeTopic()
    renderTopic(topic, fakeContent(topic), {
      loadAttempts: vi.fn((_topicId: string) =>
        Promise.resolve([...unlocked(topic), ...tries(8)]),
      ),
      at: 'practice',
    })
    expect(await note()).toHaveTextContent(
      'So far here: 8 of 8 right first time (100%). These are easy for you.',
    )
    await userEvent.click(
      within(await note()).getByRole('button', { name: 'Go to the proofs' }),
    )
    expect(
      await screen.findByRole('heading', { name: 'Prove it' }),
    ).toBeInTheDocument()
  })

  it('points back to the lesson when most first tries have been wrong', async () => {
    const topic = fakeTopic()
    renderTopic(topic, fakeContent(topic), {
      loadAttempts: vi.fn((_topicId: string) =>
        Promise.resolve([...unlocked(topic), ...tries(3)]),
      ),
      at: 'practice',
    })
    expect(await note()).toHaveTextContent('So far here: 3 of 8 right')
    expect(
      within(await note()).getByRole('button', { name: 'Back to the lesson' }),
    ).toBeInTheDocument()
  })

  it('says nothing while the practice is about as hard as it should be', async () => {
    const topic = fakeTopic()
    renderTopic(topic, fakeContent(topic), {
      loadAttempts: vi.fn((_topicId: string) =>
        Promise.resolve([...unlocked(topic), ...tries(7)]),
      ),
      at: 'practice',
    })
    await screen.findByTestId('topic-state')
    expect(
      screen.queryByRole('complementary', {
        name: 'How hard this topic has been',
      }),
    ).not.toBeInTheDocument()
  })
})
