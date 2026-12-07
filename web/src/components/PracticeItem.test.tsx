import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { AuthProvider } from '../auth/AuthProvider.tsx'
import { estimateOnDay } from '../content/estimates.ts'
import { EventLogContext } from '../events/eventLogContext.ts'
import type { CheckOutcome } from '../python/runner.ts'
import { fakeAuth } from '../test/fakeAuth.ts'
import {
  ESTIMATE,
  fakeContent,
  fakeLab,
  PARSONS,
  TYPED_COMMAND,
} from '../test/fakeContent.tsx'
import { recordingEventLog } from '../test/fakeEvents.ts'
import { allPassed, oneFailed, report } from '../test/fakePython.ts'
import { PracticeItem } from './PracticeItem.tsx'

// Worked examples hold a code runner: use the fake Python and plain-textbox
// editor instead of Pyodide and CodeMirror.
vi.mock('../python/runner.ts', () =>
  import('../test/mockPython.ts').then((module) => module.mockRunnerModule()),
)
vi.mock('./CodeEditor.tsx', () => import('../test/FakeCodeEditor.tsx'))

describe('a Parsons problem as a practice item', () => {
  it('has its own heading, and saves the program as an answer', async () => {
    const base = fakeContent()
    const content = {
      ...base,
      recall: { ...base.recall, [PARSONS.id]: PARSONS },
    }
    const { log, events } = recordingEventLog()
    render(
      <AuthProvider auth={fakeAuth(null)}>
        <EventLogContext value={log}>
          <MemoryRouter>
            <PracticeItem
              itemId={PARSONS.id}
              content={content}
              context="practice"
              position="Practice 2 of 6"
            />
          </MemoryRouter>
        </EventLogContext>
      </AuthProvider>,
    )
    expect(
      screen.getByRole('heading', { name: 'Put the lines in order' }),
    ).toBeInTheDocument()
    for (const line of PARSONS.lines) {
      await userEvent.click(
        screen.getByRole('button', { name: `Add: ${line.trim()}` }),
      )
    }
    await userEvent.click(screen.getByRole('button', { name: 'Certain' }))
    expect(screen.getByText('Correct!')).toBeInTheDocument()
    expect(events).toEqual([
      expect.objectContaining({
        type: 'answer',
        topic_id: content.topic.id,
        item_id: PARSONS.id,
        item_rev: 1,
        context: 'practice',
        correct: true,
        data: { program: PARSONS.lines.join('\n'), confidence: 'sure' },
      }),
    ])
  })
})

describe('an estimate as a practice item (ADR-0024)', () => {
  function renderEstimate() {
    const base = fakeContent()
    const content = {
      ...base,
      recall: { ...base.recall, [ESTIMATE.id]: ESTIMATE },
    }
    const { log, events } = recordingEventLog()
    render(
      <AuthProvider auth={fakeAuth(null)}>
        <EventLogContext value={log}>
          <MemoryRouter>
            <PracticeItem
              itemId={ESTIMATE.id}
              content={content}
              context="review"
            />
          </MemoryRouter>
        </EventLogContext>
      </AuthProvider>,
    )
    return { content, events }
  }
  const box = () => screen.getByRole('textbox', { name: 'Your answer' })

  it("asks a variant's numbers on its day, grades by them, and saves which", async () => {
    // An item with a second set of numbers (ADR-0024, amended 2026-12-06).
    const item = {
      ...ESTIMATE,
      variants: [
        {
          id: 'b',
          prompt: 'A VM costs $0.20 an hour, and its disk $0.05. 730 hours.',
          given: { vm: 0.2, disk: 0.05, hours: 730 },
          answer: 182.5,
          mistakes: [
            { id: 'vm-only', value: 146, why: 'The VM alone, at $0.20.' },
            { id: 'one-day', value: 6, why: 'One day, at $0.25 an hour.' },
          ],
          explanation: '(0.20 + 0.05) × 730 = 182.50 dollars.',
        },
      ],
    }
    // A day on which it's the variant's turn: one of any two days running.
    const day = ['2026-12-06', '2026-12-07'].find(
      (each) => estimateOnDay(item, each).variant === 'b',
    )
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(`${day}T12:00:00`) })
    try {
      const base = fakeContent()
      const content = { ...base, recall: { ...base.recall, [item.id]: item } }
      const { log, events } = recordingEventLog()
      render(
        <AuthProvider auth={fakeAuth(null)}>
          <EventLogContext value={log}>
            <MemoryRouter>
              <PracticeItem
                itemId={item.id}
                content={content}
                context="review"
              />
            </MemoryRouter>
          </EventLogContext>
        </AuthProvider>,
      )
      expect(screen.getByText(/\$0\.20 an hour/)).toBeInTheDocument()
      await userEvent.type(box(), '182.5')
      await userEvent.click(screen.getByRole('button', { name: 'Certain' }))
      expect(events).toEqual([
        expect.objectContaining({
          type: 'answer',
          item_id: item.id,
          correct: true,
          data: expect.objectContaining({ number: 182.5, variant: 'b' }),
        }),
      ])
    } finally {
      vi.useRealTimers()
    }
  })

  it('has its own heading, and saves what was typed and the number it was read as', async () => {
    const { content, events } = renderEstimate()
    expect(
      screen.getByRole('heading', { name: 'Work it out' }),
    ).toBeInTheDocument()
    await userEvent.type(box(), '$73')
    await userEvent.click(screen.getByRole('button', { name: 'Fairly sure' }))
    expect(events).toEqual([
      expect.objectContaining({
        type: 'answer',
        topic_id: content.topic.id,
        item_id: ESTIMATE.id,
        item_rev: 1,
        context: 'review',
        correct: false,
        data: {
          typed: '$73',
          number: 73,
          relative_error: expect.closeTo(-0.1667, 4),
          mistake: 'vm-only',
          confidence: 'fair',
        },
      }),
    ])
  })

  it("saves nothing for text it can't read as a number", async () => {
    const { events } = renderEstimate()
    await userEvent.type(box(), 'eighty')
    await userEvent.click(screen.getByRole('button', { name: 'Certain' }))
    expect(screen.getByText(/Type a number, like 1168/)).toBeVisible()
    expect(events).toEqual([])
  })
})

describe('a typed item as a practice item (ADR-0027)', () => {
  it('has its own heading, and saves what was typed and the slip it matched', async () => {
    const base = fakeContent()
    const content = {
      ...base,
      recall: { ...base.recall, [TYPED_COMMAND.id]: TYPED_COMMAND },
    }
    const { log, events } = recordingEventLog()
    render(
      <AuthProvider auth={fakeAuth(null)}>
        <EventLogContext value={log}>
          <MemoryRouter>
            <PracticeItem
              itemId={TYPED_COMMAND.id}
              content={content}
              context="practice"
            />
          </MemoryRouter>
        </EventLogContext>
      </AuthProvider>,
    )
    expect(
      screen.getByRole('heading', { name: 'Type the command' }),
    ).toBeInTheDocument()
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Your command' }),
      'docker ps --all',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Guessing' }))
    expect(events).toEqual([
      expect.objectContaining({
        type: 'answer',
        item_id: TYPED_COMMAND.id,
        item_rev: 1,
        context: 'practice',
        correct: false,
        data: {
          typed: 'docker ps --all',
          mistake: 'every-container',
          slip: false,
          confidence: 'guess',
        },
      }),
    ])
  })
})

describe('a lab as a proof item', () => {
  it("records the checker's result as a code check, marked as a lab", async () => {
    const base = fakeContent()
    const lab = fakeLab({ id: 'build-report', stage: 'build' })
    const content = {
      ...base,
      topic: { ...base.topic, prove: { ...base.topic.prove, build: lab.id } },
      exercises: { ...base.exercises, [lab.id]: lab },
    }
    const { log, events } = recordingEventLog()
    const onCheck = vi.fn()
    render(
      <AuthProvider auth={fakeAuth(null)}>
        <EventLogContext value={log}>
          <MemoryRouter>
            <PracticeItem
              itemId={lab.id}
              content={content}
              context="prove"
              onCheck={onCheck}
            />
          </MemoryRouter>
        </EventLogContext>
      </AuthProvider>,
    )
    expect(
      screen.getByRole('heading', { name: 'Build: A report from the logs' }),
    ).toBeInTheDocument()
    await userEvent.click(screen.getByLabelText("The checker's result"))
    await userEvent.paste(
      JSON.stringify({
        lab: `${content.topic.id}/${lab.id}`,
        rev: 1,
        checker: '1',
        checked_at: '2026-11-09T18:00:00+00:00',
        passed: 1,
        total: 2,
        checks: [
          { id: 'report-folder', passed: true },
          { id: 'failed-count', passed: false },
        ],
      }),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Record result' }))
    expect(onCheck).toHaveBeenCalledWith(false)
    expect(events).toEqual([
      expect.objectContaining({
        type: 'code_check',
        topic_id: content.topic.id,
        item_id: lab.id,
        context: 'prove',
        correct: false,
        hints_used: 0,
        data: {
          runtime: 'lab',
          checker: '1',
          checked_at: '2026-11-09T18:00:00+00:00',
          passed: 1,
          total: 2,
          failing: ['failed-count'],
        },
      }),
    ])
  })
})

describe('a Check of an exercise', () => {
  /** Renders the fake topic's "write" exercise in a review, with spies. */
  async function renderExercise(...outcomes: CheckOutcome[]) {
    const { setFakeRunner } = await import('../test/mockPython.ts')
    const runner = setFakeRunner()
    for (const outcome of outcomes) runner.check.mockResolvedValueOnce(outcome)
    const { log, events } = recordingEventLog()
    const onCheck = vi.fn()
    const onGraded = vi.fn()
    render(
      <AuthProvider auth={fakeAuth(null)}>
        <EventLogContext value={log}>
          <MemoryRouter>
            <PracticeItem
              itemId="write-hello"
              content={fakeContent()}
              context="review"
              onCheck={onCheck}
              onGraded={onGraded}
            />
          </MemoryRouter>
        </EventLogContext>
      </AuthProvider>,
    )
    const check = () =>
      userEvent.click(screen.getByRole('button', { name: 'Check' }))
    return { events, onCheck, onGraded, check }
  }

  const NOT_RUN = /couldn't run, so it doesn't count/

  it.each<[string, CheckOutcome]>([
    [
      "Python couldn't start",
      {
        kind: 'failed',
        message: 'Failed to fetch dynamically imported module',
      },
    ],
    [
      'the worker crashed',
      { kind: 'failed', message: 'Python stopped unexpectedly.' },
    ],
    [
      "the exercise's tests couldn't be loaded",
      report({
        status: 'error',
        message:
          "The tests couldn't be loaded. This is a problem with the exercise. ImportError: x",
      }),
    ],
  ])(
    "saves a Check that couldn't run ungraded, and counts it nowhere: %s",
    async (_why, outcome) => {
      const { events, onCheck, onGraded, check } = await renderExercise(outcome)
      await check()

      await vi.waitFor(() => expect(events).toHaveLength(1))
      // Saved, so the history shows what happened, but with no verdict and
      // no time: the time so far goes to the next real attempt.
      expect(events).toEqual([
        expect.objectContaining({
          type: 'code_check',
          item_id: 'write-hello',
          context: 'review',
          correct: undefined,
          duration_ms: null,
        }),
      ])
      expect(onCheck).not.toHaveBeenCalled()
      expect(onGraded).not.toHaveBeenCalled()
      // The learner is told, so they know to press Check again.
      expect(screen.getByText(NOT_RUN)).toBeInTheDocument()
    },
  )

  it('lets the learner try again, and the next Check that runs counts', async () => {
    const { events, onGraded, check } = await renderExercise(
      { kind: 'failed', message: 'Python stopped unexpectedly.' },
      allPassed('Greets'),
    )
    await check()
    expect(await screen.findByText(NOT_RUN)).toBeInTheDocument()

    await check()
    await vi.waitFor(() => expect(onGraded.mock.lastCall?.[0]).toBe(true))
    expect(onGraded).toHaveBeenCalledTimes(1)
    expect(screen.queryByText(NOT_RUN)).not.toBeInTheDocument()
    expect(events.map((event) => event.correct)).toEqual([undefined, true])
  })

  it("adds the time before a Check that couldn't run to the next one", async () => {
    // The attempt timer reads Date.now: pin it, and move it by hand.
    let clock = 1_000
    const now = vi.spyOn(Date, 'now').mockImplementation(() => clock)
    onTestFinished(() => now.mockRestore())
    const { events, onGraded, check } = await renderExercise(
      { kind: 'failed', message: 'Python stopped unexpectedly.' },
      allPassed('Greets'),
    )
    // The learner starts on the item...
    await userEvent.click(screen.getByRole('heading', { name: /hello/i }))
    // ...presses Check two seconds later, and it can't run...
    clock = 3_000
    await check()
    expect(await screen.findByText(NOT_RUN)).toBeInTheDocument()
    // ...then four seconds after that, it runs and passes.
    clock = 7_000
    await check()
    await vi.waitFor(() => expect(onGraded.mock.lastCall?.[0]).toBe(true))

    // All six seconds belong to the one real attempt.
    expect(events.map((event) => event.duration_ms)).toEqual([null, 6_000])
  })

  it.each<[string, CheckOutcome]>([
    ['a test failed', oneFailed('Greets')],
    ['the code ran past the time limit', { kind: 'timeout' }],
  ])('counts a Check that ran as wrong when %s', async (_why, outcome) => {
    const { events, onCheck, onGraded, check } = await renderExercise(outcome)
    await check()

    await vi.waitFor(() => expect(onGraded.mock.lastCall?.[0]).toBe(false))
    expect(onCheck).toHaveBeenCalledWith(false)
    expect(events).toEqual([
      expect.objectContaining({ type: 'code_check', correct: false }),
    ])
    expect(screen.queryByText(NOT_RUN)).not.toBeInTheDocument()
  })
})

describe('a worked example, stepped through (ADR-0022)', () => {
  it('saves the Step through as a run, marked as stepped', async () => {
    const { setFakeRunner } = await import('../test/mockPython.ts')
    setFakeRunner()
    const content = fakeContent()
    const { log, events } = recordingEventLog()
    render(
      <AuthProvider auth={fakeAuth(null)}>
        <EventLogContext value={log}>
          <MemoryRouter>
            <PracticeItem
              itemId="example-hello"
              content={content}
              context="practice"
            />
          </MemoryRouter>
        </EventLogContext>
      </AuthProvider>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Step through' }))
    expect(await screen.findByText('Step 1 of 4')).toBeInTheDocument()
    expect(events).toEqual([
      expect.objectContaining({
        type: 'code_run',
        topic_id: content.topic.id,
        item_id: 'example-hello',
        context: 'practice',
        data: expect.objectContaining({
          outcome: 'done',
          stepped: true,
          steps: 4,
          truncated: false,
        }),
      }),
    ])
  })
})
