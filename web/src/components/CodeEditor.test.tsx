import { act, render } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { CodeEditor, LEAVE_HINT } from './CodeEditor.tsx'

/**
 * A stand-in for the browser's answer to "is the system in dark mode?",
 * which the test can change later, as the system would at sunset.
 */
function fakeColourScheme(dark: boolean) {
  type Listener = (event: { matches: boolean }) => void
  const listeners = new Set<Listener>()
  const scheme = {
    matches: dark,
    addEventListener: (_: string, listener: Listener) =>
      listeners.add(listener),
    removeEventListener: (_: string, listener: Listener) =>
      listeners.delete(listener),
  }
  // CodeMirror asks its own question ("print"); that one never changes.
  const never = {
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {},
  }
  vi.stubGlobal('matchMedia', (query: string) =>
    query === '(prefers-color-scheme: dark)' ? scheme : never,
  )
  return {
    listeners,
    change(nowDark: boolean) {
      scheme.matches = nowDark
      for (const listener of listeners) listener({ matches: nowDark })
    },
  }
}

const editor = (container: HTMLElement) => container.querySelector('.cm-editor')

function renderEditor() {
  return render(
    <CodeEditor initialCode="x = 1" onChange={() => {}} label="Your code" />,
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
})

test('a light system gets the morning-trail theme', () => {
  fakeColourScheme(false)
  const { container } = renderEditor()
  expect(editor(container)).toHaveAttribute('data-theme', 'morning-trail')
})

test('a dark system gets the night-trail theme', () => {
  fakeColourScheme(true)
  const { container } = renderEditor()
  expect(editor(container)).toHaveAttribute('data-theme', 'night-trail')
})

test('the theme follows the system while the page is open, keeping the code', () => {
  const system = fakeColourScheme(false)
  const { container } = renderEditor()
  act(() => system.change(true))
  expect(editor(container)).toHaveAttribute('data-theme', 'night-trail')
  expect(container).toHaveTextContent('x = 1')
  act(() => system.change(false))
  expect(editor(container)).toHaveAttribute('data-theme', 'morning-trail')
})

test('it stops listening to the system when the editor goes away', () => {
  const system = fakeColourScheme(false)
  const { unmount } = renderEditor()
  expect(system.listeners.size).toBe(1)
  unmount()
  expect(system.listeners.size).toBe(0)
})

test('without matchMedia (some test browsers) the editor is light', () => {
  vi.stubGlobal('matchMedia', undefined)
  const { container } = renderEditor()
  expect(editor(container)).toHaveAttribute('data-theme', 'morning-trail')
})

// --- Leaving the editor by keyboard ---

const content = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('.cm-content')!

/** Presses a key in the editor; true if the editor used it itself. */
function press(target: HTMLElement, key: string, keyCode: number): boolean {
  const event = new KeyboardEvent('keydown', {
    key,
    keyCode,
    bubbles: true,
    cancelable: true,
  })
  target.dispatchEvent(event)
  return event.defaultPrevented
}

test('a visible line says how to leave, and the editor points at it', () => {
  fakeColourScheme(false)
  const { container, getByText } = renderEditor()
  const hint = getByText(LEAVE_HINT)
  expect(hint.id).not.toBe('')
  expect(content(container)).toHaveAttribute('aria-describedby', hint.id)
  expect(content(container)).toHaveAccessibleDescription(LEAVE_HINT)
})

test('Tab indents the code', () => {
  fakeColourScheme(false)
  const onChange = vi.fn()
  const { container } = render(
    <CodeEditor initialCode="x = 1" onChange={onChange} label="Your code" />,
  )
  expect(press(content(container), 'Tab', 9)).toBe(true)
  expect(onChange).toHaveBeenLastCalledWith('  x = 1')
})

test('after Esc, Tab is left to the browser, which moves on', () => {
  fakeColourScheme(false)
  const onChange = vi.fn()
  const { container } = render(
    <CodeEditor initialCode="x = 1" onChange={onChange} label="Your code" />,
  )
  press(content(container), 'Escape', 27)
  // Not used by the editor: the browser does what Tab always does.
  expect(press(content(container), 'Tab', 9)).toBe(false)
  expect(onChange).not.toHaveBeenCalled()
  // Only that one Tab: after any other key, Tab indents again.
  press(content(container), 'ArrowRight', 39)
  expect(press(content(container), 'Tab', 9)).toBe(true)
})
