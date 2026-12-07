import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { APP_NAME } from '../config.ts'
import { renderApp } from '../test/renderApp.tsx'
import { pageTitle } from './usePageTitle.ts'

// Pages with code runners: use the fake Python and plain-textbox editor
// instead of Pyodide and CodeMirror.
vi.mock('../python/runner.ts', () =>
  import('../test/mockPython.ts').then((module) => module.mockRunnerModule()),
)
vi.mock('./CodeEditor.tsx', () => import('../test/FakeCodeEditor.tsx'))

const heading = (name: string) =>
  screen.findByRole('heading', { level: 1, name }, { timeout: 10_000 })

describe('the title in the browser tab', () => {
  it('is the page, then the app name', () => {
    expect(pageTitle('Topic map')).toBe(`Topic map · ${APP_NAME}`)
  })

  // The first render warms everything up, so these get extra time.
  it.each([
    ['/', 'Today', 'Today'],
    ['/map', 'Topic map', 'Topic map: Python Foundations'],
    ['/map/no-such-track', 'No such track', 'No such track'],
    ['/topic/py.variables', 'Variables', 'Variables'],
    ['/topic/py.nothing', 'Topic not found', 'Topic not found'],
    ['/session', "Today's session", "Today's session"],
    ['/session?minutes=5', 'Just 5 minutes', 'Just 5 minutes'],
    ['/placement', 'Placement test', 'Placement test'],
    ['/glossary', 'Glossary', 'Glossary'],
    ['/sign-in', 'Sign in', 'Sign in'],
    ['/account', 'Your account', 'Your account'],
    ['/playground', 'Playground', 'Playground'],
    ['/no-such-page', 'Page not found', 'Page not found'],
  ])(
    '%s is titled for its page',
    { timeout: 15_000 },
    async (path, h1, title) => {
      renderApp(path)
      await heading(h1)
      // The title is set just after the page is drawn.
      await waitFor(() => expect(document.title).toBe(pageTitle(title)))
    },
  )

  it('changes when the page does', async () => {
    renderApp('/map')
    await userEvent.click(screen.getByRole('link', { name: 'Sign in' }))
    await heading('Sign in')
    await waitFor(() => expect(document.title).toBe(pageTitle('Sign in')))
  })
})

describe('keyboard focus on a new page', () => {
  it('stays where the browser put it when the app first opens', async () => {
    renderApp('/map')
    await heading('Topic map')
    expect(document.body).toHaveFocus()
  })

  it("moves to the new page's main heading", async () => {
    renderApp('/map')
    await userEvent.click(screen.getByRole('link', { name: 'Sign in' }))
    const h1 = await heading('Sign in')
    expect(h1).toHaveFocus()
    // Focusable by code only: Tab never stops on a heading.
    expect(h1).toHaveAttribute('tabindex', '-1')
  })

  it('moves to the heading of a page whose code loads first', async () => {
    renderApp('/map')
    await userEvent.click(screen.getByRole('link', { name: /^Variables\./ }))
    const h1 = await heading('Variables')
    // Focus moves just after the heading is drawn: on a slow machine the
    // heading can be found a moment before (seen in CI, 2026-12-07).
    await waitFor(() => expect(h1).toHaveFocus())
  })

  it('is left alone when the address points at a place in the page', async () => {
    const { router } = renderApp('/sign-in')
    const link = screen.getByRole('link', { name: 'Map' })
    link.focus()
    await act(() => router.navigate('/map#module-1'))
    await heading('Topic map')
    expect(link).toHaveFocus()
  })

  it('is left alone when only the part after "?" or "#" changes', async () => {
    const { router } = renderApp('/map')
    const link = screen.getByRole('link', { name: 'Map' })
    link.focus()
    await act(() => router.navigate('/map?from=test'))
    await act(() => router.navigate('/map#module-1'))
    expect(link).toHaveFocus()
  })
})

describe('the skip link', () => {
  it('is the first stop for Tab, and moves focus to the content', async () => {
    renderApp('/map')
    await userEvent.tab()
    const skip = screen.getByRole('link', { name: 'Skip to the content' })
    expect(skip).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    expect(screen.getByRole('main')).toHaveFocus()
    // The next Tab is the page's first link, not the header's.
    await userEvent.tab()
    expect(screen.getByRole('main')).toContainElement(
      document.activeElement as HTMLElement,
    )
  })
})
