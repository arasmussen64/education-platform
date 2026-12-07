import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  forgetHistory,
  type History,
  keptHistory,
  STALE_MS,
  subscribeToHistory,
  wantHistory,
} from './historyCache.ts'

const history = (title: string): History => ({
  attempts: [],
  index: { [title]: {} },
  stepsOpened: [],
  resets: [],
})

/** A reader whose answers the test gives, one read at a time. */
function reader() {
  const waiting: {
    resolve: (history: History) => void
    reject: (error: Error) => void
  }[] = []
  const read = vi.fn(
    () =>
      new Promise<History>((resolve, reject) => {
        waiting.push({ resolve, reject })
      }),
  )
  const settle = () => new Promise((done) => setTimeout(done, 0))
  return {
    read,
    async answer(title: string) {
      waiting.shift()?.resolve(history(title))
      await settle()
    },
    async fail() {
      waiting.shift()?.reject(new Error('offline'))
      await settle()
    },
  }
}

describe('the history kept for every page', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-07T12:00:00Z'))
  })
  afterEach(() => {
    vi.useRealTimers()
    forgetHistory()
  })

  it('reads once, however many pages ask', async () => {
    const { read, answer } = reader()
    wantHistory('ada', read)
    wantHistory('ada', read)
    expect(keptHistory(read)).toBeNull()
    await answer('first')
    wantHistory('ada', read)

    expect(read).toHaveBeenCalledTimes(1)
    expect(keptHistory(read)).toEqual({
      userId: 'ada',
      history: history('first'),
    })
  })

  it('reads again once the copy is old, showing the old one meanwhile', async () => {
    const { read, answer } = reader()
    wantHistory('ada', read)
    await answer('first')

    vi.setSystemTime(Date.now() + STALE_MS + 1)
    wantHistory('ada', read)
    expect(read).toHaveBeenCalledTimes(2)
    expect(keptHistory(read)?.history).toEqual(history('first'))

    await answer('second')
    expect(keptHistory(read)?.history).toEqual(history('second'))
  })

  it('keeps the copy it has when a quiet re-read fails', async () => {
    const { read, answer, fail } = reader()
    wantHistory('ada', read)
    await answer('first')
    vi.setSystemTime(Date.now() + STALE_MS + 1)
    wantHistory('ada', read)
    await fail()

    expect(keptHistory(read)?.history).toEqual(history('first'))
  })

  it('says so when the first read fails, and reads again for the next page', async () => {
    const { read, answer, fail } = reader()
    wantHistory('ada', read)
    await fail()
    expect(keptHistory(read)).toEqual({ userId: 'ada', history: 'failed' })

    wantHistory('ada', read)
    expect(keptHistory(read)).toBeNull()
    await answer('first')
    expect(keptHistory(read)?.history).toEqual(history('first'))
  })

  it('reads again when asked to, showing nothing until it arrives', async () => {
    const { read, answer } = reader()
    wantHistory('ada', read)
    await answer('first')
    wantHistory('ada', read, { again: true })

    expect(keptHistory(read)).toBeNull()
    await answer('second')
    expect(keptHistory(read)?.history).toEqual(history('second'))
  })

  it("never shows one learner another's history", async () => {
    const { read, answer } = reader()
    wantHistory('ada', read)
    await answer('ada')

    wantHistory('grace', read)
    expect(keptHistory(read)).toBeNull()
    await answer('grace')
    expect(keptHistory(read)).toEqual({
      userId: 'grace',
      history: history('grace'),
    })
  })

  it('drops an answer that arrives after a newer read began', async () => {
    const { read, answer } = reader()
    wantHistory('ada', read)
    wantHistory('grace', read)
    await answer('ada')
    expect(keptHistory(read)).toBeNull()
    await answer('grace')
    expect(keptHistory(read)?.userId).toBe('grace')
  })

  it('tells the pages listening, and forgets when asked', async () => {
    const { read, answer } = reader()
    const listener = vi.fn()
    const stop = subscribeToHistory(listener)
    wantHistory('ada', read)
    await answer('first')
    expect(listener).toHaveBeenCalled()

    forgetHistory()
    expect(keptHistory(read)).toBeNull()
    stop()
  })
})
