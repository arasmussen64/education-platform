import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { APP_NAME } from './config.ts'
import { renderApp } from './test/renderApp.tsx'

// Topic pages contain code runners: use the fake Python and plain-textbox
// editor instead of Pyodide and CodeMirror.
vi.mock('./python/runner.ts', () =>
  import('./test/mockPython.ts').then((module) => module.mockRunnerModule()),
)
vi.mock(
  './components/CodeEditor.tsx',
  () => import('./test/FakeCodeEditor.tsx'),
)

// Renders the real app routes as if the browser were at `path`.
function renderAt(path: string) {
  renderApp(path)
}

describe('app routes', () => {
  // Today and topic pages load their code first, so tests wait for them. The
  // first render also warms everything up, so its test gets the most time.
  it(
    'shows the app name and the main navigation',
    { timeout: 15_000 },
    async () => {
      renderAt('/')
      expect(
        await screen.findByRole(
          'link',
          { name: APP_NAME },
          { timeout: 10_000 },
        ),
      ).toBeInTheDocument()
      const nav = screen.getByRole('navigation', { name: 'Main' })
      expect(nav).toHaveTextContent('Today')
      expect(nav).toHaveTextContent('Map')
      expect(nav).toHaveTextContent('Playground')
    },
  )

  it('shows the Today page at /', async () => {
    renderAt('/')
    expect(
      await screen.findByRole(
        'heading',
        { name: 'Today' },
        { timeout: 10_000 },
      ),
    ).toBeInTheDocument()
    // Signed out, so there's no history to show.
    expect(screen.getByText(/to see what to revisit today/)).toBeInTheDocument()
  })

  it('shows the placement test at /placement', async () => {
    renderAt('/placement')
    expect(
      await screen.findByRole(
        'heading',
        { name: 'Placement test' },
        { timeout: 10_000 },
      ),
    ).toBeInTheDocument()
    // Signed out, so it can't place anyone yet.
    expect(screen.getByText(/to take the placement test/)).toBeInTheDocument()
  })

  it('shows the topic map at /map, with every module', () => {
    renderAt('/map')
    expect(
      screen.getByRole('heading', { name: 'Topic map' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Module 1: First programs' }),
    ).toBeInTheDocument()
    // The map opens as the picture, where a link also says the topic's
    // state and what it rests on.
    expect(screen.getByRole('link', { name: /^Variables\./ })).toHaveAttribute(
      'href',
      '/topic/py.variables',
    )
  })

  // Topic pages load their code and content first, so these wait for them.
  it('shows the requested topic at /topic/:topicId', async () => {
    renderAt('/topic/py.variables')
    expect(
      await screen.findByRole(
        'heading',
        { level: 1, name: 'Variables' },
        { timeout: 10_000 },
      ),
    ).toBeInTheDocument()
  })

  it('shows a finished topic from content/, with its compiled lesson', async () => {
    renderAt('/topic/py.programs-and-print')
    expect(
      await screen.findByRole(
        'heading',
        { level: 1, name: 'Programs and print' },
        { timeout: 10_000 },
      ),
    ).toBeInTheDocument()
    const learn = screen.getByRole('region', { name: 'Learn' })
    expect(within(learn).getByText('What to watch for')).toBeInTheDocument()
    expect(within(learn).getByTitle(/CS50P Lecture 0/)).toHaveAttribute(
      'src',
      'https://www.youtube-nocookie.com/embed/JP7ITIXGpHk?start=24&end=591&rel=0',
    )
    expect(learn).toHaveTextContent(
      'This clip: 0:24 to 9:51 (about 9 minutes).',
    )
    // The practice is the topic's second part (ADR-0025).
    await userEvent.click(
      screen.getByRole('button', { name: 'Next: Part 2, Practice' }),
    )
    // It shows one of its items at a time (amended 2026-12-06): five of the
    // topic's seven, since the lesson asks the other two itself.
    expect(screen.getByRole('region', { name: 'Practice' })).toHaveTextContent(
      'Question 1 of 5',
    )
  })

  it("says when a topic doesn't exist", async () => {
    renderAt('/topic/py.nothing')
    expect(
      await screen.findByRole(
        'heading',
        { name: 'Topic not found' },
        { timeout: 10_000 },
      ),
    ).toBeInTheDocument()
  })

  it('shows the account page at /account', () => {
    renderAt('/account')
    expect(
      screen.getByRole('heading', { name: 'Your account' }),
    ).toBeInTheDocument()
    // Signed out, so there's no data to download.
    expect(
      screen.getByText(/to see your account and download your data/),
    ).toBeInTheDocument()
  })

  it('shows a not-found page for unknown addresses', () => {
    renderAt('/no-such-page')
    expect(
      screen.getByRole('heading', { name: 'Page not found' }),
    ).toBeInTheDocument()
  })
})
