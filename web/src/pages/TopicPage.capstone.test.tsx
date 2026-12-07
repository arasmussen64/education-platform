import { render, screen, within } from '@testing-library/react'
import type { MDXComponents } from 'mdx/types'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../auth/AuthProvider.tsx'
import { fetchStepsOpened } from '../checkpoints/stepsOpened.ts'
import { capstoneWord, getTopic, placeOf } from '../content/content.ts'
import type { TopicContent } from '../content/types.ts'
import { EventLogContext } from '../events/eventLogContext.ts'
import type { Attempt } from '../followups/followUps.ts'
import { fakeAuth, fakeUser } from '../test/fakeAuth.ts'
import { fakeCheckpointContent } from '../test/fakeContent.tsx'
import { recordingEventLog } from '../test/fakeEvents.ts'
import { setFakeRunner } from '../test/mockPython.ts'
import { TopicView } from './TopicPage.tsx'

// A capstone is a checkpoint that ends a track or a stage of one: a project
// across modules (the top-tier plan, item 19). Its page is a checkpoint's
// page, with words that fit and, after everything that's checked, its brief.

vi.mock('../python/runner.ts', () =>
  import('../test/mockPython.ts').then((module) => module.mockRunnerModule()),
)
vi.mock(
  '../components/CodeEditor.tsx',
  () => import('../test/FakeCodeEditor.tsx'),
)
vi.mock('../checkpoints/stepsOpened.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../checkpoints/stepsOpened.ts')>()),
  fetchStepsOpened: vi.fn(),
}))

/** Noon on December 7, wherever the test runs. */
const DEC_7 = new Date(2026, 11, 7, 12)

/** Stands in for a compiled lesson.mdx of plain text, as a brief is. */
function FakeBrief(_props: { components?: MDXComponents }) {
  return (
    <>
      <h3>Write the README</h3>
      <p>Hand the folder to a stranger.</p>
    </>
  )
}

/** Passing proofs for a topic, as the server would send them back. */
function proofsOf(topicId: string): Attempt[] {
  const topic = getTopic(topicId)
  const check = (item: string): Attempt => ({
    id: `check-${topicId}-${item}`,
    type: 'code_check',
    topic_id: topicId,
    item_id: item,
    correct: true,
    occurred_at: DEC_7.toISOString(),
  })
  return [
    check(topic?.prove.build ?? ''),
    check(topic?.prove.debug ?? ''),
    { ...check('explain'), id: `explain-${topicId}`, type: 'explain_submit' },
  ]
}

/**
 * The fake checkpoint, standing where the Python track's capstone stands
 * (or left as Module 1's checkpoint), with or without a brief.
 */
function renderCheckpoint({ capstone = true, brief = true } = {}) {
  const fake = fakeCheckpointContent()
  const content: TopicContent = {
    ...fake,
    topic: capstone
      ? {
          ...fake.topic,
          id: 'py.capstone',
          title: 'Capstone: a tool',
          prerequisites: ['py.m6.checkpoint'],
        }
      : fake.topic,
    Lesson: brief ? FakeBrief : null,
  }
  const { log } = recordingEventLog()
  render(
    <AuthProvider auth={fakeAuth(fakeUser())}>
      <EventLogContext value={log}>
        <MemoryRouter>
          <TopicView
            topic={content.topic}
            content={content}
            loadAttempts={vi.fn((_topicId: string) =>
              Promise.resolve(content.topic.prerequisites.flatMap(proofsOf)),
            )}
          />
        </MemoryRouter>
      </EventLogContext>
    </AuthProvider>,
  )
}

describe('a capstone page', () => {
  beforeEach(() => {
    setFakeRunner()
    vi.mocked(fetchStepsOpened).mockResolvedValue([])
  })

  it('has a place in the track: after the last module, as a capstone', () => {
    expect(placeOf('py.capstone')).toMatchObject({
      number: 6,
      role: 'capstone',
    })
  })

  it('says it brings the track together, not a module', () => {
    renderCheckpoint()
    expect(screen.getByText(/Capstone, after module 6: /)).toBeInTheDocument()
    expect(
      screen.getByText(/About 60 minutes for the whole capstone/),
    ).toBeInTheDocument()
    const about = screen.getByRole('region', { name: 'About this capstone' })
    expect(about).toHaveTextContent(
      'It brings together everything in the track so far, in one project.',
    )
    // No short list of topics to go back to: it stands on all of them.
    expect(within(about).queryByRole('link')).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Prove it' })).toHaveTextContent(
      'Three checks show you can use everything in the track so far on your own',
    )
  })

  it('shows its brief after everything that is checked, and says it is not checked', () => {
    renderCheckpoint()
    const brief = screen.getByRole('region', { name: 'Make it yours' })
    expect(brief).toHaveTextContent('Not checked, and nothing waits for it')
    expect(
      within(brief).getByRole('heading', { name: 'Write the README' }),
    ).toBeInTheDocument()
    expect(brief).toHaveTextContent('Hand the folder to a stranger.')
    // After the proof and the way through, so it's the last thing on the page.
    const sections = screen
      .getAllByRole('region')
      .filter((region) => region.tagName === 'SECTION')
    expect(sections.at(-1)).toBe(brief)
    const steps = screen.getByRole('region', { name: 'Stuck? Try it in steps' })
    expect(
      steps.compareDocumentPosition(brief) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  it('has no brief when the checkpoint has no lesson file', () => {
    renderCheckpoint({ brief: false })
    expect(
      screen.queryByRole('region', { name: 'Make it yours' }),
    ).not.toBeInTheDocument()
  })

  it("leaves a module's checkpoint in its own words", () => {
    renderCheckpoint({ capstone: false, brief: false })
    expect(
      screen.getByRole('region', { name: 'About this checkpoint' }),
    ).toHaveTextContent('It brings together everything in this module.')
    expect(screen.getByRole('region', { name: 'Prove it' })).toHaveTextContent(
      'Three checks show you can use everything in this module on your own',
    )
  })
})

describe('a project that is not one of its track’s capstones', () => {
  // Finance and Markets plans "Capstone 1" for after Module 6. Its Module 1
  // project is attached the same way and must not borrow that name.
  it('is called a project by its id', () => {
    expect(capstoneWord('fin.m1.project')).toBe('project')
    expect(capstoneWord('py.capstone')).toBe('capstone')
    expect(capstoneWord('ml.capstone')).toBe('capstone')
  })

  it('has a place after Module 1 of the finance track', () => {
    expect(placeOf('fin.m1.project')).toMatchObject({
      number: 1,
      role: 'capstone',
    })
  })
})
