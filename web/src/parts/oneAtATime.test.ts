import { describe, expect, it } from 'vitest'
import type { ItemState } from '../progress/itemStates.ts'
import { fakeContent, fakeTopic } from '../test/fakeContent.tsx'
import {
  firstToShow,
  nextToShow,
  partEnd,
  type PracticePart,
  recallShowAll,
  rememberShowAll,
  shownIn,
} from './oneAtATime.ts'

const TOPIC = 'py.values-and-types'
const content = fakeContent(fakeTopic())
/** A part of three items: a, b and c. */
const part: PracticePart = {
  id: 'practice-2',
  kind: 'practice',
  title: 'Practice',
  minutes: 30,
  start: 8,
  items: ['a', 'b', 'c'].map((itemId) => ({ itemId, content })),
}
const place = (item: string) => `place-item-${TOPIC}-${item}`
const states = (entries: Record<string, ItemState>) =>
  new Map(
    Object.entries(entries).map(([id, state]) => [`${TOPIC}/${id}`, state]),
  )
const none = new Set<string>()

describe('which practice item to show', () => {
  it('starts at the first item not got right', () => {
    expect(firstToShow(part, { states: states({}), optional: none })).toBe(
      place('a'),
    )
    expect(
      firstToShow(part, {
        states: states({ a: 'done', b: 'tried' }),
        optional: none,
      }),
    ).toBe(place('b'))
  })

  it('starts at the first item when nothing is known (signed out)', () => {
    expect(firstToShow(part, { states: null, optional: none })).toBe(place('a'))
  })

  it('skips what the quick check made optional', () => {
    expect(
      firstToShow(part, {
        states: states({}),
        optional: new Set([`${TOPIC}/a`]),
      }),
    ).toBe(place('b'))
  })

  it('shows the end card when nothing is left', () => {
    expect(
      firstToShow(part, {
        states: states({ a: 'done', c: 'done' }),
        optional: new Set([`${TOPIC}/b`]),
      }),
    ).toBe('practice-2-end')
    expect(partEnd({ ...part, id: 'practice-1' })).toBe('practice-end')
  })

  it('moves on to the next item below that is still to do', () => {
    const standing = { states: states({ b: 'done' }), optional: none }
    expect(nextToShow(part, place('a'), standing)).toBe(place('c'))
    // An item got right on this visit counts, before it's saved.
    expect(
      nextToShow(part, place('a'), {
        states: null,
        optional: none,
        rightHere: new Set([`${TOPIC}/b`]),
      }),
    ).toBe(place('c'))
  })

  it('never goes back up to a skipped item: the end card comes instead', () => {
    const standing = { states: states({}), optional: none }
    expect(nextToShow(part, place('c'), standing)).toBe('practice-2-end')
  })

  it('stops at a worked example only until something below it is tried', () => {
    // A Python worked example has no Check, so it's never marked done.
    const withExample: PracticePart = {
      ...part,
      items: ['example-hello', 'mcq-print', 'predict-print'].map((itemId) => ({
        itemId,
        content,
      })),
    }
    const fresh = { states: states({}), optional: none }
    expect(firstToShow(withExample, fresh)).toBe(place('example-hello'))
    expect(nextToShow(withExample, place('example-hello'), fresh)).toBe(
      place('mcq-print'),
    )
    expect(
      firstToShow(withExample, {
        states: states({ 'mcq-print': 'tried' }),
        optional: none,
      }),
    ).toBe(place('mcq-print'))
    expect(
      firstToShow(withExample, {
        states: states({ 'mcq-print': 'done', 'predict-print': 'done' }),
        optional: none,
      }),
    ).toBe('practice-2-end')
  })

  it("knows an item by its card's id or its heading's, and the end card", () => {
    expect(shownIn(part, place('b'))).toBe(place('b'))
    expect(shownIn(part, 'item-b')).toBe(place('b'))
    expect(shownIn(part, 'practice-2-end')).toBe('practice-2-end')
    expect(shownIn(part, 'place-recap')).toBeNull()
    expect(shownIn(part, null)).toBeNull()
  })
})

describe('remembering "Show all questions"', () => {
  it('is one at a time until asked, then remembered, then forgotten', () => {
    expect(recallShowAll()).toBe(false)
    rememberShowAll(true)
    expect(recallShowAll()).toBe(true)
    rememberShowAll(false)
    expect(recallShowAll()).toBe(false)
  })

  it('copes with storage that is missing or broken', () => {
    expect(recallShowAll(null)).toBe(false)
    const broken = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
      removeItem: () => {
        throw new Error('blocked')
      },
    }
    expect(() => rememberShowAll(true, broken)).not.toThrow()
    expect(recallShowAll(broken)).toBe(false)
  })
})
