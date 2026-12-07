// A practice part shows one item at a time (ADR-0025, amended 2026-12-06):
// which item that is, which comes next, and the learner's choice to see the
// whole list instead. The rules live here, away from the page, so they can
// be tested without drawing anything.
import { itemPlace } from '../place/useCurrentPlace.ts'
import { type ItemState, itemKey } from '../progress/itemStates.ts'
import { partAnchor, type LadderItem, type TopicPart } from './topicParts.ts'

export type PracticePart = Extract<TopicPart, { kind: 'practice' }>

/** What the page needs to know to tell which items are left to do. */
export type Standing = {
  /** Each attempted item's state, by itemKey, or null while unknown. */
  states: Map<string, ItemState> | null
  /** Items the quick check made optional, by itemKey. */
  optional: Set<string>
  /**
   * Items got right on this visit, by itemKey. A signed-out visitor has no
   * saved states, so this is all the page knows about them.
   */
  rightHere?: Set<string>
}

export function keyOf(item: LadderItem): string {
  return itemKey(item.content.topic.id, item.itemId)
}

export function placeOf(item: LadderItem): string {
  return itemPlace(item.content.topic.id, item.itemId)
}

/** Whether an item has been got right, as far as the page knows. */
export function isDone(item: LadderItem, standing: Standing): boolean {
  const key = keyOf(item)
  return (
    standing.states?.get(key) === 'done' ||
    (standing.rightHere?.has(key) ?? false)
  )
}

/**
 * Whether an item has anything to get right. A Python worked example
 * doesn't: it's a finished program to read and run, with no Check, so no
 * answer of it is ever saved. (A lab's worked example is checked like any
 * lab.)
 */
export function isGraded(item: LadderItem): boolean {
  const exercise = item.content.exercises[item.itemId]
  if (!exercise) return true
  return exercise.stage !== 'worked_example' || exercise.runtime === 'lab'
}

/**
 * Whether an item is still to do: something to get right that hasn't been,
 * and not made optional by the quick check (which "Next not done" in the
 * outline skips too).
 */
export function isToDo(item: LadderItem, standing: Standing): boolean {
  return (
    isGraded(item) &&
    !isDone(item, standing) &&
    !standing.optional.has(keyOf(item))
  )
}

/**
 * Whether the page should stop at an item on the way down the part: one
 * still to do, or a worked example the learner hasn't got past. Nothing
 * says a worked example was read, so the sign is that an item below it has
 * been tried: without that rule, every visit would open at the example.
 */
function stopsAt(part: PracticePart, index: number, standing: Standing) {
  const item = part.items[index]!
  if (isGraded(item)) return isToDo(item, standing)
  if (isDone(item, standing)) return false
  const tried = (each: LadderItem) =>
    standing.states?.has(keyOf(each)) || isDone(each, standing)
  return !part.items.slice(index + 1).some(tried)
}

/**
 * The id of the card that ends a part ("practice-end", "practice-2-end").
 * It's what the page shows once nothing in the part is left to do.
 */
export function partEnd(part: PracticePart): string {
  return `${partAnchor(part)}-end`
}

/**
 * What a part shows when the learner opens it: its first item still to do
 * (or a worked example not got past yet), or its end card when there's
 * none.
 */
export function firstToShow(part: PracticePart, standing: Standing): string {
  const first = part.items.find((_, index) => stopsAt(part, index, standing))
  return first ? placeOf(first) : partEnd(part)
}

/**
 * What comes after an item: the next one below it still to do, or the end
 * card. It never goes back up to an item that was skipped, so pressing Next
 * or "Skip for now" always ends somewhere; the end card lists what's left.
 */
export function nextToShow(
  part: PracticePart,
  shown: string,
  standing: Standing,
): string {
  const from = part.items.findIndex((item) => placeOf(item) === shown)
  const next = part.items.find(
    (_, index) => index > from && stopsAt(part, index, standing),
  )
  return next ? placeOf(next) : partEnd(part)
}

/**
 * The thing in this part that an id points at: an item's place (from its
 * card's id, "place-item-…", or its heading's, "item-…") or the end card.
 * Null when the id is something else, or nothing.
 */
export function shownIn(
  part: PracticePart,
  anchor: string | null,
): string | null {
  if (anchor === null) return null
  if (anchor === partEnd(part)) return anchor
  const item = part.items.find(
    (each) => anchor === placeOf(each) || anchor === `item-${each.itemId}`,
  )
  return item ? placeOf(item) : null
}

// The learner's choice to see every question of a part at once, kept on this
// device. A convenience, not a record: it lives in localStorage, which can
// be empty or missing (a private window, cleared site data), and then the
// page shows one question at a time, as it does by default.

const SHOW_ALL_KEY = 'practice:show-all'

function defaultStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

/** Whether the learner asked, on this device, to see all questions at once. */
export function recallShowAll(
  storage: Pick<Storage, 'getItem'> | null = defaultStorage(),
): boolean {
  try {
    return storage?.getItem(SHOW_ALL_KEY) === 'yes'
  } catch {
    return false
  }
}

/** Remembers that choice, or forgets it when it's back to one at a time. */
export function rememberShowAll(
  showAll: boolean,
  storage: Pick<Storage, 'setItem' | 'removeItem'> | null = defaultStorage(),
): void {
  try {
    if (showAll) storage?.setItem(SHOW_ALL_KEY, 'yes')
    else storage?.removeItem(SHOW_ALL_KEY)
  } catch {
    // Storage full or blocked: the choice lasts for this visit only.
  }
}
