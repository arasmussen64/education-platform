import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { PROGRESS_FILL } from '../components/styles.ts'
import { getTopic, isOpen, placeOf } from '../content/content.ts'
import type { Module, Topic, Track } from '../content/types.ts'
import {
  layoutModule,
  type MapBox,
  type MapEdge,
  type MapSizes,
  type ModuleLayout,
} from './mapLayout.ts'
import type { TopicBadge } from './topicBadge.ts'

// One module of the map as a picture: a box for each topic, a line from a
// topic down to each one that rests on it, and the module's checkpoint as a
// bar across the foot. Where the boxes and lines go is worked out in
// mapLayout.ts; this file only draws them.
//
// The boxes are ordinary links laid over an SVG that holds the lines. So a
// title wraps like any text, the Tab key goes through the topics row by row
// (an order the module can be learned in), and a screen reader hears each
// link say its state and what it rests on.

/** How far above its end a line stops, to leave room for the arrowhead. */
const ARROW = 6

export function ModulePicture({
  track,
  module,
  number,
  sizes,
  badgeFor,
  nextId,
}: {
  track: Track
  module: Module
  number: number
  sizes: MapSizes
  /** The label a topic carries: its state, or whether it can be opened. */
  badgeFor: (topic: Topic) => TopicBadge
  /** The topic to work on next in this track, if the page knows it. */
  nextId?: string
}) {
  const { layout, describe } = useMemo(() => {
    const layout = layoutModule(
      {
        topics: module.topics.filter((id) => getTopic(id) !== undefined),
        checkpoint: getTopic(module.checkpoint)?.id,
        prerequisitesOf: (id) => getTopic(id)?.prerequisites ?? [],
      },
      sizes,
    )
    return { layout, describe: describer(layout, track) }
  }, [track, module, sizes])
  // The topic under the pointer or holding keyboard focus: its lines and
  // the topics at their other ends are drawn stronger.
  const [active, setActive] = useState<string | null>(null)
  const related = new Set(
    active
      ? [
          active,
          ...(layout.restsOn.get(active) ?? []),
          ...(layout.leadsTo.get(active) ?? []),
        ]
      : [],
  )
  const touches = (edge: MapEdge) => edge.from === active || edge.to === active
  const all = [
    ...layout.boxes,
    ...(layout.checkpoint ? [layout.checkpoint] : []),
  ]
  const activeTopic = active ? getTopic(active) : undefined

  return (
    <figure
      aria-label={`Picture of Module ${number}: ${module.title}`}
      className="space-y-1"
    >
      {/* The box is only as wide as its picture. It is wider than the page
          only if the measuring failed; then it scrolls here, and the page
          itself never scrolls sideways. */}
      <div className="w-fit max-w-full overflow-x-auto rounded-2xl border border-line bg-sunken">
        <div
          className="relative mx-auto"
          style={{ width: layout.width, height: layout.height }}
          onMouseLeave={() => setActive(null)}
        >
          <svg
            aria-hidden="true"
            width={layout.width}
            height={layout.height}
            className="absolute inset-0"
            fill="none"
          >
            {all.map(
              (box) =>
                (layout.outside.get(box.id)?.length ?? 0) > 0 && (
                  <OutsideMark key={box.id} box={box} />
                ),
            )}
            {/* The active topic's lines last, so they lie on top. */}
            {layout.edges
              .filter((edge) => !touches(edge))
              .map((edge) => (
                <EdgeLine key={`${edge.from} ${edge.to}`} edge={edge} />
              ))}
            {layout.edges.filter(touches).map((edge) => (
              <EdgeLine key={`${edge.from} ${edge.to}`} edge={edge} strong />
            ))}
          </svg>
          <ol>
            {all.map((box) => {
              const topic = getTopic(box.id)
              if (!topic) return null
              return (
                <li
                  key={box.id}
                  className="absolute"
                  style={{
                    left: box.x,
                    top: box.y,
                    width: box.width,
                    height: box.height,
                  }}
                >
                  <PictureNode
                    topic={topic}
                    badge={badgeFor(topic)}
                    description={describe(box.id)}
                    isNext={box.id === nextId}
                    isBar={box === layout.checkpoint}
                    highlighted={related.has(box.id)}
                    onActive={(on) => setActive(on ? box.id : null)}
                  />
                </li>
              )
            })}
          </ol>
        </div>
      </div>
      {/* The same words the links say to a screen reader, for the eye. Only
          where there's a pointer to hover with; a finger has none. */}
      <figcaption
        aria-hidden="true"
        className="hidden min-h-10 text-sm text-muted [@media(hover:hover)]:block"
      >
        {activeTopic
          ? `${activeTopic.title}. ${describe(activeTopic.id)}`
          : 'Point at a topic, or tab to it, to see what it rests on and what it leads to.'}
      </figcaption>
    </figure>
  )
}

/**
 * A topic's box: a link to the topic, with its title and its state. Also
 * used on its own for a capstone, which stands after its module.
 */
export function PictureNode({
  topic,
  badge,
  description,
  isNext = false,
  isBar = false,
  highlighted = false,
  onActive,
}: {
  topic: Topic
  badge: TopicBadge
  /** What it rests on and leads to, in words. */
  description: string
  isNext?: boolean
  /** A checkpoint or a capstone: drawn with a heavier edge. */
  isBar?: boolean
  highlighted?: boolean
  onActive?: (on: boolean) => void
}) {
  const edge = isNext || highlighted ? 'border-ink' : 'border-line-strong'
  const weight = isBar || isNext ? 'border-2' : 'border'
  // A box has its title above its state; a bar, which is wide and low, has
  // them side by side.
  const shape = isBar
    ? 'items-center justify-between'
    : 'flex-col items-start justify-between'
  return (
    <Link
      to={`/topic/${topic.id}`}
      // One sentence for a screen reader: the title, the state, then what
      // the lines show.
      aria-label={`${topic.title}. ${badge.label}.${isNext ? ' Next up.' : ''} ${description}`}
      onMouseEnter={() => onActive?.(true)}
      onFocus={() => onActive?.(true)}
      onBlur={() => onActive?.(false)}
      className={`relative flex h-full gap-x-3 gap-y-1 rounded-xl px-2.5 py-2 ${shape} ${weight} ${edge} ${
        isOpen(topic)
          ? 'bg-card shadow-card hover:border-ink'
          : 'border-dashed bg-paper hover:border-ink'
      }`}
    >
      <span className="line-clamp-2 min-w-0 font-display text-sm leading-tight font-semibold">
        {topic.title}
      </span>
      <span
        className={`inline-flex max-w-full shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${
          badge.done ? PROGRESS_FILL : 'border-line bg-sunken text-ink'
        }`}
      >
        <span aria-hidden="true">{badge.icon}</span>
        {badge.label}
      </span>
      {isNext && (
        <span className="absolute -top-2.5 right-2 rounded-full bg-ink px-2 py-0.5 text-[11px] leading-tight font-semibold text-paper">
          Next up
        </span>
      )}
    </Link>
  )
}

/** A line with an arrowhead where it ends, on the topic that rests on it. */
function EdgeLine({
  edge,
  strong = false,
}: {
  edge: MapEdge
  strong?: boolean
}) {
  const points = edge.points
  const start = points[0]
  const end = points.at(-1)!
  const tip = end.y - ARROW
  let path: string
  if (points.length === 2) {
    // Across one gap: a gentle S, leaving and arriving straight down.
    const middle = (start.y + tip) / 2
    path = `M ${start.x} ${start.y} C ${start.x} ${middle}, ${end.x} ${middle}, ${end.x} ${tip}`
  } else {
    const corners = points
      .slice(1, -1)
      .map((point) => `L ${point.x} ${point.y}`)
    path = `M ${start.x} ${start.y} ${corners.join(' ')} L ${end.x} ${tip}`
  }
  return (
    <g className={strong ? 'fill-ink stroke-ink' : 'fill-muted stroke-muted'}>
      <path
        d={path}
        fill="none"
        strokeWidth={strong ? 2.5 : 1.5}
        strokeLinejoin="round"
      />
      <polygon
        stroke="none"
        points={`${end.x - 4},${end.y - ARROW - 1} ${end.x + 4},${end.y - ARROW - 1} ${end.x},${end.y}`}
      />
    </g>
  )
}

/**
 * A dotted tick on a box's top edge: this topic also rests on something that
 * isn't in this module's picture (an earlier module, or another track).
 */
function OutsideMark({ box }: { box: MapBox }) {
  const x = box.x + 16
  return (
    <g className="fill-muted stroke-muted">
      <path
        d={`M ${x} ${box.y - 7} L ${x} ${box.y}`}
        strokeDasharray="2 3"
        strokeWidth={1.5}
      />
      <circle cx={x} cy={box.y - 9} r={2} stroke="none" />
    </g>
  )
}

/** "A", "A and B", "A, B and C". */
function listOf(words: string[]): string {
  if (words.length < 2) return words.join('')
  return `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`
}

/**
 * Makes the sentence for each topic: what it rests on (the lines into it,
 * and anything outside this module) and what it leads to.
 */
function describer(layout: ModuleLayout, track: Track) {
  const title = (id: string) => getTopic(id)?.title ?? 'a topic not on this map'
  /** A topic outside the module, with where it is. */
  const elsewhere = (id: string) => {
    const place = placeOf(id)
    if (!place) return title(id)
    return place.track.id === track.id
      ? `${title(id)} (Module ${place.number})`
      : `${title(id)} (${place.track.title})`
  }
  const sentences = new Map<string, string>()
  for (const id of layout.restsOn.keys()) {
    const outside = (layout.outside.get(id) ?? []).map(elsewhere)
    const isCheckpoint = id === layout.checkpoint?.id
    const under =
      isCheckpoint && layout.checkpointRestsOnAll && layout.boxes.length > 0
        ? ['every topic in this module', ...outside]
        : [...(layout.restsOn.get(id) ?? []).map(title), ...outside]
    const over = (layout.leadsTo.get(id) ?? []).map(title)
    sentences.set(
      id,
      [
        under.length > 0
          ? `Rests on ${listOf(under)}.`
          : 'Rests on nothing before it.',
        ...(over.length > 0 ? [`Leads to ${listOf(over)}.`] : []),
      ].join(' '),
    )
  }
  return (id: string) => sentences.get(id) ?? ''
}
