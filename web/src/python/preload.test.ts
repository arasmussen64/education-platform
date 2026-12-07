import { describe, expect, it, vi } from 'vitest'
import { routes } from '../routes.tsx'
import { pythonPreloader, savesData, showsCodeEditor } from './preload.ts'

/** Runs the work at once, where the browser would wait for a quiet moment. */
const atOnce = (work: () => void) => work()

describe('showsCodeEditor', () => {
  it('is true for the pages that can show an editor', () => {
    for (const path of [
      '/',
      '/session',
      '/session/',
      '/placement',
      '/playground',
      '/topic/py.variables',
    ]) {
      expect(showsCodeEditor(path), path).toBe(true)
    }
  })

  it('is false for the pages that never do', () => {
    for (const path of [
      '/sign-in',
      '/map',
      '/map/cloud',
      '/account',
      '/glossary',
      '/nowhere',
      '/topic',
    ]) {
      expect(showsCodeEditor(path), path).toBe(false)
    }
  })

  it('has an answer on purpose for every page in the app', () => {
    // A new page lands here: decide whether it shows an editor, add it to
    // one of the lists below, and to showsCodeEditor if it does.
    const withEditor = ['(index)', 'topic/:topicId', 'session', 'placement']
    const without = ['map/:trackId?', 'glossary', 'sign-in', 'account', '*']
    const pages = routes[0].children![0].children!.map(
      (route) => route.path ?? '(index)',
    )
    expect(pages.sort()).toEqual(
      [...withEditor, 'playground', ...without].sort(),
    )
  })
})

describe('savesData', () => {
  it('is true only when the browser says the learner asked for it', () => {
    expect(savesData({ connection: { saveData: true } })).toBe(true)
    expect(savesData({ connection: { saveData: false } })).toBe(false)
    expect(savesData({ connection: {} })).toBe(false)
    // Firefox and Safari have no navigator.connection.
    expect(savesData({})).toBe(false)
  })
})

describe('pythonPreloader', () => {
  it("doesn't start Python on a page with no editor", () => {
    const start = vi.fn()
    const opened = pythonPreloader(start, {}, atOnce)
    opened('/sign-in')
    opened('/map')
    expect(start).not.toHaveBeenCalled()
  })

  it('starts it when the learner reaches a page with one, and only once', () => {
    const start = vi.fn()
    const opened = pythonPreloader(start, {}, atOnce)
    opened('/map')
    opened('/topic/py.variables')
    expect(start).toHaveBeenCalledTimes(1)
    opened('/playground')
    opened('/')
    expect(start).toHaveBeenCalledTimes(1)
  })

  it('waits for the browser to have a quiet moment', () => {
    const start = vi.fn()
    let quiet: () => void = () => undefined
    const opened = pythonPreloader(start, {}, (work) => {
      quiet = work
    })
    opened('/playground')
    expect(start).not.toHaveBeenCalled()
    quiet()
    expect(start).toHaveBeenCalledTimes(1)
  })

  it('never starts it for a learner who is saving data', () => {
    const start = vi.fn()
    const opened = pythonPreloader(
      start,
      { connection: { saveData: true } },
      atOnce,
    )
    opened('/topic/py.variables')
    opened('/playground')
    expect(start).not.toHaveBeenCalled()
  })
})
