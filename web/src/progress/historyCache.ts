// The learner's history as the server sent it, kept for as long as the app
// is open. Every page works its progress out from the same history, and
// before this each page read it again from the server: the map, then Today,
// then a topic, each waiting on the same answer. Now the first page reads
// it and the rest use what's here straight away.
//
// What's kept can go out of date: an answer given on a phone isn't in the
// laptop's copy. So a copy older than STALE_MS is read again, quietly, the
// next time a page asks for it; the page shows the old copy meanwhile.
// Answers given on this device never wait for that: useProgress adds the
// event log's own rows on top.
import type { Attempt } from '../followups/followUps.ts'
import type { SkillIndex } from '../followups/skillIndex.ts'
import type { TrackReset } from '../resets/resets.ts'
import type { StepsOpened } from './progress.ts'

/** Everything read once for a learner. */
export type History = {
  attempts: Attempt[]
  index: SkillIndex
  /** When they opened a checkpoint's steps (ADR-0012). */
  stepsOpened: StepsOpened[]
  /** When they started a track over (ADR-0029). */
  resets: TrackReset[]
}

/** What the server sent, and for whom, so another learner never sees it. */
export type Fetched = { userId: string; history: History | 'failed' }

/** Reads a learner's history from the server. */
export type ReadHistory = () => Promise<History>

/** How old a copy may be before it's read again: five minutes. */
export const STALE_MS = 5 * 60 * 1000

type Entry = {
  fetched: Fetched | null
  /** When `fetched` arrived, in milliseconds. */
  at: number
  /** Counts the reads started, so a slow old one can't overwrite a newer. */
  reading: number
  /** The learner a read is out for, or null when none is. */
  readingFor: string | null
}

// One copy for each way of reading: the app has one (the whole history),
// and a test that reads its own gets its own.
let entries = new WeakMap<ReadHistory, Entry>()
const listeners = new Set<() => void>()

function entryOf(read: ReadHistory): Entry {
  let entry = entries.get(read)
  if (!entry) {
    entry = { fetched: null, at: 0, reading: 0, readingFor: null }
    entries.set(read, entry)
  }
  return entry
}

function tell() {
  for (const listener of listeners) listener()
}

export function subscribeToHistory(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** What's kept for this way of reading: null while the first read is out. */
export function keptHistory(read: ReadHistory): Fetched | null {
  return entries.get(read)?.fetched ?? null
}

/**
 * Makes sure this learner's history is here, or on its way. Does nothing
 * when a fresh copy is kept or a read is already out. `again` reads it
 * whatever is kept, and shows nothing until it arrives ("Try again").
 */
export function wantHistory(
  userId: string,
  read: ReadHistory,
  { again = false, now = Date.now() } = {},
): void {
  const entry = entryOf(read)
  const kept = entry.fetched?.userId === userId ? entry.fetched : null
  const usable = kept !== null && kept.history !== 'failed'
  if (!again) {
    if (entry.readingFor === userId) return
    if (usable && now - entry.at < STALE_MS) return
  }
  // Another learner's copy, or a failed one, is never shown while reading.
  if (!usable || again) {
    entry.fetched = null
    tell()
  }
  const reading = ++entry.reading
  entry.readingFor = userId
  read().then(
    (history) => {
      if (entry.reading !== reading) return
      entry.readingFor = null
      entry.fetched = { userId, history }
      entry.at = Date.now()
      tell()
    },
    () => {
      if (entry.reading !== reading) return
      entry.readingFor = null
      // A quiet re-read that fails leaves the copy the page already shows.
      if (entry.fetched?.userId === userId) return
      entry.fetched = { userId, history: 'failed' }
      tell()
    },
  )
}

/** Forgets every copy: the learner signed out, or a test ended. */
export function forgetHistory(): void {
  entries = new WeakMap()
  tell()
}
