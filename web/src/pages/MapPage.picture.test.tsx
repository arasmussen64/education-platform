import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../auth/AuthProvider.tsx'
import { getTopic } from '../content/content.ts'
import { EventLogContext } from '../events/eventLogContext.ts'
import type { Attempt } from '../followups/followUps.ts'
import { fetchAttempts } from '../followups/history.ts'
import { fakeAuth, fakeUser } from '../test/fakeAuth.ts'
import { recordingEventLog } from '../test/fakeEvents.ts'
import { MapPage } from './MapPage.tsx'

// The map as a picture: the view it opens in. MapPage.test.tsx has the list.
// The history normally comes from the server; here each test supplies it.
// The topics are the real ones from content/.
vi.mock('../followups/history.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../followups/history.ts')>()),
  fetchAttempts: vi.fn(),
}))
vi.mock('../placement/history.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../placement/history.ts')>()),
  fetchPlacements: vi.fn(async () => []),
}))
vi.mock('../checkpoints/stepsOpened.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../checkpoints/stepsOpened.ts')>()),
  fetchStepsOpened: vi.fn(async () => []),
}))

const PRINT = getTopic('py.programs-and-print')!

let lastId = 0
function attempt(
  topicId: string,
  itemId: string | undefined,
  type: Attempt['type'],
  correct: boolean,
): Attempt {
  return {
    id: `attempt-${++lastId}`,
    type,
    topic_id: topicId,
    item_id: itemId ?? '',
    correct,
    occurred_at: '2026-11-06T12:00:00.000Z',
  }
}

/** The three proof checks of "Programs and print", passed: it's Learned. */
function printLearned(): Attempt[] {
  return [
    attempt(PRINT.id, PRINT.prove.build, 'code_check', true),
    attempt(PRINT.id, PRINT.prove.debug, 'code_check', true),
    attempt(PRINT.id, 'explain', 'explain_submit', true),
  ]
}

function renderMap(
  history: Attempt[],
  { signedIn = true, path = '/map' } = {},
) {
  vi.mocked(fetchAttempts).mockReset()
  vi.mocked(fetchAttempts).mockResolvedValue(history)
  render(
    <AuthProvider auth={fakeAuth(signedIn ? fakeUser() : null)}>
      <EventLogContext value={recordingEventLog().log}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/map/:trackId?" element={<MapPage />} />
          </Routes>
        </MemoryRouter>
      </EventLogContext>
    </AuthProvider>,
  )
}

/** The picture of the track's first module. */
function firstModule() {
  return within(
    screen.getByRole('figure', { name: 'Picture of Module 1: First programs' }),
  )
}

// A topic proved on Nov 6, 2026 has a review due a few days later. These
// tests aren't about reviews, so they run at the end of that day, whatever
// day it really is. Only Date is faked: the timers that findBy and userEvent
// rely on stay real.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 10, 6, 23))
  return () => vi.useRealTimers()
})

describe('the switch between the picture and the list', () => {
  it('opens as the picture, and says which view is on', () => {
    renderMap([], { signedIn: false })
    const views = within(screen.getByRole('group', { name: 'Show the map as' }))
    expect(views.getByRole('button', { name: 'Picture' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(views.getByRole('button', { name: 'List' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(
      screen.getAllByRole('figure', { name: /^Picture of Module/ }),
    ).toHaveLength(6)
  })

  it('shows the list instead, and remembers it on the device', async () => {
    renderMap([], { signedIn: false })
    await userEvent.click(screen.getByRole('button', { name: 'List' }))

    expect(screen.getByRole('button', { name: 'List' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(
      screen.queryByRole('figure', { name: /^Picture of Module/ }),
    ).toBeNull()
    // The list's link is the title alone, with the summary under it.
    const variables = screen.getByRole('link', { name: 'Variables' })
    expect(variables).toHaveAttribute('href', '/topic/py.variables')
    expect(localStorage.getItem('map:view')).toBe('list')

    await userEvent.click(screen.getByRole('button', { name: 'Picture' }))
    expect(
      screen.getAllByRole('figure', { name: /^Picture of Module/ }),
    ).toHaveLength(6)
    expect(localStorage.getItem('map:view')).toBeNull()
  })

  it('opens as the list for a learner who chose it', () => {
    localStorage.setItem('map:view', 'list')
    renderMap([], { signedIn: false })
    expect(screen.getByRole('button', { name: 'List' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('link', { name: 'Variables' })).toBeInTheDocument()
    expect(
      screen.queryByRole('figure', { name: /^Picture of Module/ }),
    ).toBeNull()
  })
})

describe('the picture of a module', () => {
  it('has a link to each topic and to the checkpoint, in an order to learn them', () => {
    renderMap([], { signedIn: false })
    const links = firstModule().getAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/topic/py.programs-and-print',
      '/topic/py.values-and-types',
      '/topic/py.variables',
      '/topic/py.arithmetic',
      '/topic/py.strings-and-input',
      '/topic/py.m1.checkpoint',
    ])
  })

  it('says what each topic rests on and leads to', () => {
    renderMap([], { signedIn: false })
    expect(
      firstModule().getByRole('link', {
        name: 'Programs and print. Ready. Rests on nothing before it. Leads to Values and types.',
      }),
    ).toBeInTheDocument()
    expect(
      firstModule().getByRole('link', {
        name: /^Variables\. Ready\. Rests on Values and types\. Leads to /,
      }),
    ).toBeInTheDocument()
    expect(
      firstModule().getByRole('link', {
        name: 'Checkpoint 1: receipt calculator. Ready. Rests on every topic in this module.',
      }),
    ).toBeInTheDocument()
  })

  it('names a prerequisite in an earlier module', () => {
    renderMap([], { signedIn: false })
    const second = within(
      screen.getByRole('figure', { name: /^Picture of Module 2:/ }),
    )
    expect(
      second.getAllByRole('link', {
        name: /Rests on .*Checkpoint 1: receipt calculator \(Module 1\)/,
      }).length,
    ).toBeGreaterThanOrEqual(1)
  })

  it("shows a signed-in learner each topic's state, and which is next", async () => {
    renderMap(printLearned())
    expect(
      await firstModule().findByRole('link', {
        name: /^Programs and print\. Learned\./,
      }),
    ).toBeInTheDocument()
    const next = firstModule().getByRole('link', {
      name: /^Values and types\. Available\. Next up\./,
    })
    // In words on the box too, not only for a screen reader.
    expect(within(next).getByText('Available')).toBeInTheDocument()
    expect(within(next).getByText('Next up')).toBeInTheDocument()
    expect(
      firstModule().getByRole('link', { name: /^Variables\. Locked\./ }),
    ).toBeInTheDocument()
    expect(screen.getAllByText('Next up')).toHaveLength(1)
  })

  it('shows a signed-out visitor only whether a topic can be opened', () => {
    renderMap([], { signedIn: false })
    expect(
      firstModule().getByRole('link', { name: /^Variables\. Ready\./ }),
    ).toBeInTheDocument()
    expect(screen.queryByText('Next up')).toBeNull()
    expect(fetchAttempts).not.toHaveBeenCalled()
  })

  it('spells out the topic that has keyboard focus', async () => {
    renderMap([], { signedIn: false })
    await userEvent.tab()
    // Tab until a topic in the picture has focus: the links above it are
    // the tracks, the placement test and the two views.
    const first = firstModule().getByRole('link', {
      name: /^Programs and print\./,
    })
    for (
      let presses = 0;
      presses < 20 && document.activeElement !== first;
      presses++
    ) {
      await userEvent.tab()
    }
    expect(first).toHaveFocus()
    expect(
      screen.getByText(
        'Programs and print. Rests on nothing before it. Leads to Values and types.',
      ),
    ).toBeInTheDocument()
    await userEvent.tab()
    expect(
      firstModule().getByRole('link', { name: /^Values and types\./ }),
    ).toHaveFocus()
  })
})

describe('a track whose outlines load when its map is first shown', () => {
  it('draws the cloud track once they arrive, with its capstones', async () => {
    renderMap([], { signedIn: false, path: '/map/cloud-solutions-architect' })
    expect(screen.getByText("Loading this track's map…")).toBeInTheDocument()
    const first = await screen.findByRole(
      'figure',
      { name: 'Picture of Module 1: Linux and the command line' },
      // The first load turns 357 outline files into code, which can take a
      // few seconds on a slow machine (CI).
      { timeout: 15_000 },
    )
    expect(within(first).getAllByRole('link').length).toBeGreaterThan(10)
    expect(
      screen.getAllByRole('figure', { name: /^Picture of Module/ }),
    ).toHaveLength(31)
    // A module that is still an outline says so on each box.
    expect(screen.getAllByText('Coming soon').length).toBeGreaterThan(100)
    expect(
      screen.getByRole('link', {
        name: /^Capstone 1: one product, three clouds\. .*Rests on every module so far\.$/,
      }),
    ).toHaveAttribute('href', '/topic/csa.capstone-1')
  }, 20_000)
})
