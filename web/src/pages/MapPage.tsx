import { type ReactNode, useEffect, useMemo, useState } from 'react'
import { Link, NavLink, useLocation, useParams } from 'react-router'
import { FoundationsList } from '../components/FoundationsList.tsx'
import { usePageTitle } from '../components/usePageTitle.ts'
import {
  BAR_FILL,
  BAR_TRACK,
  CHIP,
  DONE_CHIP,
  SECONDARY_BUTTON,
  YOU_ARE_HERE,
} from '../components/styles.ts'
import {
  capstoneWord,
  getTopic,
  getTrack,
  isOpen,
  loadTrackTopics,
  mainTrack,
  topicIdsOf,
  tracks,
  trackTopicsLoaded,
} from '../content/content.ts'
import {
  type ModuleFoundations,
  trackFoundations,
} from '../content/foundations.ts'
import type { Module, Topic, Track } from '../content/types.ts'
import {
  type PlacementRecord,
  subjectOfFoundations,
} from '../placement/history.ts'
import { usePlacements } from '../placement/usePlacements.ts'
import { type MapSizes, sizesFor } from '../map/mapLayout.ts'
import { type MapView, recallMapView, rememberMapView } from '../map/mapView.ts'
import { ModulePicture, PictureNode } from '../map/ModulePicture.tsx'
import { badgeOf, type TopicBadge } from '../map/topicBadge.ts'
import { useElementWidth } from '../map/useElementWidth.ts'
import {
  furtherParts,
  nextUp,
  PROOFS,
  stateOf,
  type TopicProgress,
} from '../progress/progress.ts'
import { countModule } from '../progress/modules.ts'
import { type ProgressState, useProgress } from '../progress/useProgress.ts'
import { memoryPercent } from '../reviews/reviews.ts'

// The topic map: every topic in a track, by module (v1 spec, F9), each with
// its state for the signed-in learner (F8). /map shows the first track, and
// /map/<track id> another. It can be seen two ways: as a picture of what
// rests on what (map/ModulePicture.tsx), or as a list with each topic's
// summary and memory. The learner switches between them.
export function MapPage() {
  const { trackId } = useParams()
  const track = trackId ? getTrack(trackId) : mainTrack()
  if (!track) return <UnknownTrack />
  return <TrackMap key={track.id} track={track} />
}

type OutlinesState = 'loading' | 'ready' | 'failed'

/**
 * Whether the track's topic outlines are here. The main track's are bundled
 * with the app; another track's download the first time its map is shown
 * (content.ts), so this says "loading" until they arrive.
 */
function useTrackOutlines(track: Track): [OutlinesState, () => void] {
  const [state, setState] = useState<OutlinesState>(() =>
    trackTopicsLoaded(track.id) ? 'ready' : 'loading',
  )
  useEffect(() => {
    if (state !== 'loading') return
    let current = true
    loadTrackTopics(track.id).then(
      () => current && setState('ready'),
      () => current && setState('failed'),
    )
    return () => {
      current = false
    }
  }, [track.id, state])
  return [state, () => setState('loading')]
}

function TrackMap({ track }: { track: Track }) {
  const [outlines, retryOutlines] = useTrackOutlines(track)
  if (outlines !== 'ready') {
    return (
      <section className="space-y-8">
        <TrackHeader track={track} />
        {outlines === 'loading' ? (
          <p className="text-sm text-muted">Loading this track's map…</p>
        ) : (
          <p className="flex flex-wrap items-center gap-2 text-sm">
            This track's map couldn't load. Check your connection, then try
            again.
            <button
              type="button"
              onClick={retryOutlines}
              className={SECONDARY_BUTTON}
            >
              Try again
            </button>
          </p>
        )}
      </section>
    )
  }
  return <LoadedTrackMap track={track} />
}

/** The title, the links to the other tracks, and the track's summary. */
function TrackHeader({
  track,
  children,
}: {
  track: Track
  children?: ReactNode
}) {
  // The track is in the title, so two tracks' maps can be told apart in
  // the browser's tabs and history.
  usePageTitle(`Topic map: ${track.title}`)
  return (
    <header className="space-y-3">
      <h1 className="text-3xl font-bold sm:text-4xl">Topic map</h1>
      <TrackSwitcher current={track} />
      <p className="max-w-2xl text-muted">
        <span className="font-medium">{track.title}:</span> {track.summary}
      </p>
      <p className="text-sm">
        Know some of this already?{' '}
        <Link to="/placement" className="underline">
          Take the placement test
        </Link>
        .
      </p>
      {children}
    </header>
  )
}

function LoadedTrackMap({ track }: { track: Track }) {
  const topics = useMemo(
    () =>
      topicIdsOf(track)
        .map((id) => getTopic(id))
        .filter((topic) => topic !== undefined),
    [track],
  )
  // A topic may build on another track's topics (the ML track's math on
  // Python Foundations). Each module lists the ones it needs, all the way
  // down, and their states need their progress too.
  const foundations = useMemo(() => trackFoundations(track), [track])
  const withPrerequisites = useMemo(
    () => [...topics, ...foundations.flatMap((each) => each.topics)],
    [topics, foundations],
  )
  const progress = useProgress(withPrerequisites)
  // Each foundations list shows its own placement result, if it has one.
  const placements = usePlacements()
  useScrollToHash()
  // Drafts count as "still being written": the dev server can open them,
  // but the note is about what a learner can do.
  const anythingReady = topics.some((topic) => topic.status === 'ready')
  // Read the clock once, when the map opens, for the memory percentages.
  const [now] = useState(() => new Date().toISOString())
  // Picture or list: the learner's choice, kept on this device.
  const [view, setView] = useState<MapView>(recallMapView)
  const chooseView = (chosen: MapView) => {
    rememberMapView(chosen)
    setView(chosen)
  }
  // How wide the modules are on this screen decides how many columns the
  // picture has: two on a phone, up to five on a laptop.
  const [modulesRef, width] = useElementWidth<HTMLOListElement>(720)
  // Less 2: the picture's box has a one-pixel border on each side.
  const sizes = useMemo(() => sizesFor(width - 2), [width])
  // The picture marks the topic to work on next in this track (F12's rule:
  // the one in progress, else the first Available).
  const nextId = useMemo(() => {
    if (progress.status !== 'ready') return undefined
    return nextUp(topics.filter(isOpen), progress.progress)?.topic.id
  }, [topics, progress])

  return (
    <section className="space-y-8">
      <TrackHeader track={track}>
        {!anythingReady && (
          <p className="text-sm text-muted">
            This track is an outline so far: every topic is still being written.
            It's on the map so you can see where everything fits.
          </p>
        )}
        <ProgressStatus state={progress} />
      </TrackHeader>
      <ViewSwitch view={view} onChoose={chooseView} />
      <ol ref={modulesRef} className="space-y-8">
        {track.modules.map((module, index) => (
          <ModuleSection
            key={module.id}
            track={track}
            module={module}
            number={index + 1}
            view={view}
            sizes={sizes}
            nextId={nextId}
            foundations={foundations[index]}
            placement={
              placements.status === 'ready'
                ? placements.latest.get(subjectOfFoundations(module.id))
                : undefined
            }
            progress={progress}
            now={now}
          />
        ))}
      </ol>
    </section>
  )
}

/**
 * The two ways to see the map. Two buttons, the pressed one said to a
 * screen reader with aria-pressed and shown to the eye with a tick as well
 * as the darker fill. Under them, how to read the picture.
 */
function ViewSwitch({
  view,
  onChoose,
}: {
  view: MapView
  onChoose: (view: MapView) => void
}) {
  const choices: { view: MapView; label: string }[] = [
    { view: 'picture', label: 'Picture' },
    { view: 'list', label: 'List' },
  ]
  return (
    <div className="space-y-2">
      <fieldset className="inline-flex rounded-xl border border-line-strong bg-card p-1">
        <legend className="sr-only">Show the map as</legend>
        {choices.map((choice) => {
          const pressed = choice.view === view
          return (
            <button
              key={choice.view}
              type="button"
              aria-pressed={pressed}
              onClick={() => onChoose(choice.view)}
              className={`rounded-lg px-4 py-1.5 text-sm font-medium ${
                pressed ? 'bg-ink text-paper' : 'text-ink hover:bg-sunken'
              }`}
            >
              {pressed && <span aria-hidden="true">✓ </span>}
              {choice.label}
            </button>
          )
        })}
      </fieldset>
      {view === 'picture' ? (
        <p className="max-w-2xl text-sm text-muted">
          Read each module from the top down. An arrow runs from a topic to one
          that rests on it, and every module ends at its checkpoint. A dotted
          tick on a topic's top edge means it also rests on something from an
          earlier module or another track. The list has each topic's summary and
          how well you remember it.
        </p>
      ) : (
        <p className="max-w-2xl text-sm text-muted">
          The picture shows what each topic rests on.
        </p>
      )}
    </div>
  )
}

/**
 * Scrolls to the part of the map a link names (/map/finance#foundations-…),
 * as a browser does for a page it loads, since moving within the app doesn't.
 */
function useScrollToHash() {
  const { hash } = useLocation()
  useEffect(() => {
    if (!hash) return
    document
      .getElementById(decodeURIComponent(hash.slice(1)))
      ?.scrollIntoView?.()
  }, [hash])
}

/** Links to the other tracks, once there's more than one. */
function TrackSwitcher({ current }: { current: Track }) {
  const all = tracks()
  if (all.length < 2) return null
  return (
    <nav aria-label="Tracks">
      <ul className="flex flex-wrap gap-2">
        {all.map((track, index) => (
          <li key={track.id}>
            <NavLink
              // The first track lives at /map itself. NavLink marks the
              // current one with aria-current="page".
              to={index === 0 ? '/map' : `/map/${track.id}`}
              end
              className={`inline-block rounded-full border px-4 py-1.5 text-sm ${
                track.id === current.id
                  ? YOU_ARE_HERE
                  : 'border-line-strong bg-card font-medium hover:bg-sunken'
              }`}
            >
              {track.title}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/** A module's topics and checkpoint, then its capstone if it has one. */
function ModuleSection({
  track,
  module,
  number,
  view,
  sizes,
  nextId,
  foundations,
  placement,
  progress,
  now,
}: {
  track: Track
  module: Module
  number: number
  view: MapView
  /** The picture's sizes for this screen. */
  sizes: MapSizes
  /** The track's next topic, which the picture marks. */
  nextId?: string
  /** The other tracks' topics this module builds on. */
  foundations?: ModuleFoundations
  /** The latest placement test of that list alone (ADR-0021). */
  placement?: PlacementRecord
  progress: ProgressState
  now: string
}) {
  // A state needs the learner's progress, and a topic that can be opened.
  // The list and the picture both get their labels here, so they can't
  // disagree.
  const known = (topic: Topic) =>
    progress.status === 'ready' && isOpen(topic) ? progress.progress : undefined
  const badgeFor = (topic: Topic): TopicBadge => {
    const learnerProgress = known(topic)
    return badgeOf(
      topic,
      learnerProgress ? stateOf(topic, learnerProgress) : undefined,
    )
  }
  const rows = (ids: string[]) =>
    ids.map((topicId) => {
      const topic = getTopic(topicId)
      if (!topic) return null
      return (
        <TopicRow
          key={topicId}
          topic={topic}
          progress={known(topic)?.get(topicId)}
          badge={badgeFor(topic)}
          now={now}
        />
      )
    })
  const capstone = module.capstone ? getTopic(module.capstone) : undefined
  // How far through the module the learner is (progress/modules.ts), once
  // anything in it can be opened.
  const count =
    progress.status === 'ready'
      ? countModule(module, progress.progress, (id) => {
          const topic = getTopic(id)
          return topic !== undefined && isOpen(topic)
        })
      : null

  return (
    <>
      <li className="space-y-3">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <h2 className="text-xl font-semibold">
            Module {number}: {module.title}
          </h2>
          {count && count.open > 0 && (
            <p className="text-sm text-muted">
              {count.proven} of {count.open} proven
            </p>
          )}
        </div>
        {count && count.open > 0 && (
          // The count beside the heading says the same.
          <div aria-hidden="true" className={`max-w-xs ${BAR_TRACK}`}>
            {count.proven > 0 && (
              <div
                className={BAR_FILL}
                style={{ width: `${(100 * count.proven) / count.open}%` }}
              />
            )}
          </div>
        )}
        {foundations && foundations.topics.length > 0 && (
          <FoundationsList
            track={track}
            module={module}
            number={number}
            topics={foundations.topics}
            placement={placement}
            progress={
              progress.status === 'ready' ? progress.progress : undefined
            }
          />
        )}
        {view === 'picture' ? (
          <ModulePicture
            track={track}
            module={module}
            number={number}
            sizes={sizes}
            badgeFor={badgeFor}
            nextId={nextId}
          />
        ) : (
          <ol className="space-y-2">
            {rows([...module.topics, module.checkpoint])}
          </ol>
        )}
      </li>
      {capstone && (
        <li className="space-y-3">
          <h2 className="text-xl font-semibold">
            {capstoneWord(capstone.id) === 'project' ? 'Project' : 'Capstone'}
          </h2>
          {view === 'picture' ? (
            // A capstone stands on every module before it, so it gets a
            // box of its own and no lines.
            <div
              className="max-w-full"
              style={{ width: 2 * sizes.nodeWidth, height: sizes.nodeHeight }}
            >
              <PictureNode
                topic={capstone}
                badge={badgeFor(capstone)}
                description="Rests on every module so far."
                isNext={capstone.id === nextId}
                isBar
              />
            </div>
          ) : (
            <ol className="space-y-2">{rows([capstone.id])}</ol>
          )}
        </li>
      )}
    </>
  )
}

function UnknownTrack() {
  usePageTitle('No such track')
  return (
    <section className="space-y-3">
      <h1 className="text-3xl font-bold sm:text-4xl">No such track</h1>
      <p>
        There's no track at this address.{' '}
        <Link to="/map" className="underline">
          See the topic map
        </Link>
        .
      </p>
    </section>
  )
}

/** Says while the learner's progress loads, or if it couldn't. */
function ProgressStatus({ state }: { state: ProgressState }) {
  if (state.status === 'loading') {
    return <p className="text-sm text-muted">Loading your progress…</p>
  }
  if (state.status === 'failed') {
    return (
      <p className="flex flex-wrap items-center gap-2 text-sm">
        Your progress couldn't load. Check your connection, then try again.
        <button
          type="button"
          onClick={state.retry}
          className={SECONDARY_BUTTON}
        >
          Try again
        </button>
      </p>
    )
  }
  return null
}

/** "build", "build and debug", "build, debug and explain". */
function listOf(words: string[]): string {
  if (words.length < 2) return words.join('')
  return `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`
}

/**
 * The proof checks passed on a topic that isn't Learned yet, if any. A
 * checkpoint with further parts numbers its parts, as its own page does:
 * part 1 is the build, part 2 the debug, and part 3 on are prove.more
 * (ADR-0012, amended 2026-11-11), so a part still to do is never hidden
 * behind "build, debug and explain".
 */
function passedNote(topic: Topic, progress: TopicProgress): string | null {
  if (progress.learnedAt) return null
  const parts = furtherParts(topic)
  const passed =
    parts.length === 0
      ? PROOFS.filter((proof) => progress.passed[proof])
      : [
          ...(progress.passed.build ? ['part 1'] : []),
          ...(progress.passed.debug ? ['part 2'] : []),
          ...parts
            .filter((part) => progress.partsPassed?.[part.id])
            .map((part) => `part ${part.number}`),
          ...(progress.passed.explain ? ['explain'] : []),
        ]
  return passed.length === 0 ? null : `Proof checks passed: ${listOf(passed)}`
}

function TopicRow({
  topic,
  progress,
  badge,
  now,
}: {
  topic: Topic
  /** The learner's progress, once it has loaded. */
  progress?: TopicProgress
  /**
   * A signed-in learner sees the topic's state (F8); everyone else, whether
   * it can be opened. Never colour alone: an icon and a word (F9).
   */
  badge: TopicBadge
  now: string
}) {
  const open = isOpen(topic)
  const note = progress ? passedNote(topic, progress) : null
  // The living map: a Learned topic shows how well it's predicted to be
  // remembered right now, so the spacing is something the learner can see.
  const memory = progress?.card ? memoryPercent(progress.card, now) : null
  return (
    <li
      // The whole row lifts under the pointer; the title is the link.
      className={`rounded-xl border px-4 py-3 ${
        open
          ? 'border-line bg-card shadow-card hover:border-line-strong'
          : 'border-dashed border-line-strong'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <Link
          to={`/topic/${topic.id}`}
          className="font-display text-lg font-semibold underline-offset-2 hover:underline"
        >
          {topic.title}
        </Link>
        <span className={badge.done ? DONE_CHIP : CHIP}>
          <span aria-hidden="true">{badge.icon} </span>
          {badge.label}
        </span>
      </div>
      <p className="text-sm text-muted">{topic.summary}</p>
      {note && <p className="mt-1 text-sm font-medium text-ink">{note}</p>}
      {memory !== null && (
        <p className="mt-1 flex items-center gap-2 text-sm text-muted">
          <span>Memory: {memory}%</span>
          {/* The words carry the meaning; the bar only shows it at a glance. */}
          <meter
            className="h-2 w-24"
            min={0}
            max={100}
            low={90}
            // The best value is 100: without this the browser takes the
            // middle, 50, and colours a fading topic as the good one.
            optimum={100}
            value={memory}
            aria-hidden="true"
          />
        </p>
      )}
    </li>
  )
}
