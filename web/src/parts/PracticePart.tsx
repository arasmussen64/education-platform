import { type MouseEvent, type ReactNode, useRef, useState } from 'react'
import { PracticeItem } from '../components/PracticeItem.tsx'
import { SectionHeading } from '../components/SectionHeading.tsx'
import { CARD, PRIMARY_BUTTON, SECONDARY_BUTTON } from '../components/styles.ts'
import { PracticeSquares } from '../components/TopicOutline.tsx'
import type { TopicContent } from '../content/types.ts'
import type { ItemState } from '../progress/itemStates.ts'
import {
  isDone,
  isGraded,
  isToDo,
  keyOf,
  nextToShow,
  partEnd,
  placeOf,
  type PracticePart as Part,
  type Standing,
} from './oneAtATime.ts'
import { type LadderItem, partAnchor } from './topicParts.ts'

type Props = {
  content: TopicContent
  part: Part
  /** How many items the whole ladder has. */
  total: number
  /** Each attempted item's state, by itemKey, once known. */
  states: Map<string, ItemState> | null
  /** The items already done when the page opened, by itemKey, once known. */
  doneAtLoad: Set<string> | null
  /** Items the quick check made optional, by itemKey. */
  optional: Set<string>
  eyebrow?: string
  /** True when the learner chose to see every item at once. */
  showAll: boolean
  onShowAll: (showAll: boolean) => void
  /**
   * What's on screen when one item shows at a time: an item's place, or the
   * part's end card (`partEnd`). Null while the page is still finding out
   * where the learner is.
   */
  shown: string | null
  /** Puts an item's place, or the end card, on screen straight away. */
  onShow: (shown: string) => void
  /** The title of the part after this one, if there is one. */
  nextPart?: string
}

/**
 * One part of the practice ladder, in order: each step asks a little more
 * (F5). It shows one item at a time (ADR-0025, amended 2026-12-06): the
 * learner can't read ahead, the item in hand has their whole attention, and
 * each answer ends in a step forward. "Show all questions" brings back the
 * whole list. Items are numbered across the whole ladder, as the outline
 * numbers them.
 */
export function PracticePart({
  content,
  part,
  total,
  states,
  doneAtLoad,
  optional,
  eyebrow,
  showAll,
  onShowAll,
  shown,
  onShow,
  nextPart,
}: Props) {
  // What was answered on this visit, by itemKey, and whether any answer was
  // right. It decides between "Next question" and "Skip for now", and it is
  // all the page knows about a signed-out visitor, whose answers aren't
  // saved.
  const [answered, setAnswered] = useState<Map<string, boolean>>(new Map())
  const progressRow = useRef<HTMLDivElement>(null)
  const { items } = part
  if (items.length === 0) return null

  const standing: Standing = {
    states,
    optional,
    rightHere: new Set(
      [...answered].filter(([, right]) => right).map(([key]) => key),
    ),
  }
  const interleaved = items.some((item) => item.content !== content)
  const anchor = partAnchor(part)
  const endId = partEnd(part)
  const index = items.findIndex((item) => placeOf(item) === shown)
  const current = items[index]

  /** Shows an item or the end card, with keyboard focus on its heading. */
  function show(place: string) {
    // The page draws it before this returns, so it's there to focus.
    onShow(place)
    // Only scrolls when the row has gone off the screen (after a long
    // exercise, say), so the page doesn't jump when it needn't.
    progressRow.current?.scrollIntoView({ block: 'nearest' })
    const target = document.getElementById(place)
    const heading = target?.querySelector('h3') ?? target
    heading?.focus({ preventScroll: true })
  }

  /** One item's card, as the list and the single view both show it. */
  function card(item: LadderItem, after?: ReactNode) {
    const key = keyOf(item)
    const number = part.start + items.indexOf(item) + 1
    return (
      <PracticeItem
        key={key}
        itemId={item.itemId}
        content={item.content}
        context="practice"
        position={
          item.content === content
            ? `Practice ${number} of ${total}`
            : `Practice ${number} of ${total} · from ${item.content.topic.title}`
        }
        status={states?.get(key)}
        collapsed={doneAtLoad?.has(key) ?? false}
        placeId={placeOf(item)}
        after={after}
        another
        onGraded={(correct) =>
          setAnswered((before) =>
            new Map(before).set(key, correct || before.get(key) === true),
          )
        }
      />
    )
  }

  /** An item's state for its numbered square. */
  function squareState(item: LadderItem): ItemState | undefined {
    const saved = states?.get(keyOf(item))
    if (saved) return saved
    // A signed-out visitor's answers on this visit.
    const right = answered.get(keyOf(item))
    return right === undefined ? undefined : right ? 'done' : 'tried'
  }

  return (
    <section aria-labelledby={anchor} className="space-y-4">
      <SectionHeading id={anchor} eyebrow={eyebrow}>
        {part.title}
      </SectionHeading>
      <p className="text-muted">
        {showAll
          ? 'Work through these in order. Each one asks a little more of you.'
          : 'One at a time, in order. Each one asks a little more of you.'}
        {interleaved &&
          ' One question is from an earlier topic, to keep it fresh.'}
      </p>
      <div
        ref={progressRow}
        className="flex flex-wrap items-center gap-x-4 gap-y-2"
      >
        {!showAll && (
          <>
            {/* <output> is read out when its text changes, so a screen
                reader hears where the learner has moved to. */}
            <output className="text-sm font-semibold">
              {current
                ? `Question ${index + 1} of ${items.length}`
                : shown === endId
                  ? 'End of this part'
                  : 'Finding your place…'}
            </output>
            <PracticeSquares
              part={part}
              stateOf={squareState}
              isOptional={(item) => optional.has(keyOf(item))}
              current={shown}
              follow={(place) => (event: MouseEvent) => {
                event.preventDefault()
                show(place)
              }}
              label="Questions in this part"
              row
            />
          </>
        )}
        <button
          type="button"
          onClick={() => onShowAll(!showAll)}
          className="text-sm text-muted underline"
        >
          {showAll ? 'Show one question at a time' : 'Show all questions'}
        </button>
      </div>
      {showAll &&
        items.map((item) => {
          const key = keyOf(item)
          const number = part.start + items.indexOf(item) + 1
          // Practice the quick check showed the learner knows: folded and
          // quieter, a click away (ADR-0025, amended 2026-11-16). One done
          // before this visit is folded away anyway. (Not one done during it,
          // so answering it doesn't move the card out of its fold.)
          if (!optional.has(key) || doneAtLoad?.has(key)) return card(item)
          return (
            <details
              key={key}
              className="rounded-lg border border-dashed border-line-strong px-4 py-3"
            >
              <summary className="cursor-pointer text-sm text-muted">
                Practice {number} of {total} · Optional: you seem to know this,
                from your quick check
              </summary>
              <div className="mt-3">{card(item)}</div>
            </details>
          )
        })}
      {!showAll && shown === null && (
        // The first item to do depends on the saved answers, which are still
        // loading. Showing item 1 meanwhile would swap it for another under
        // the learner's hands.
        <p className={CARD}>Finding where you are in this part…</p>
      )}
      {!showAll && current && (
        <>
          {optional.has(keyOf(current)) && !isDone(current, standing) && (
            <p className="text-sm text-muted">
              Optional: you seem to know this, from your quick check.
            </p>
          )}
          {card(
            current,
            <Onward
              // An exercise moves on with the forward button once it's
              // passed; a quick question, once it's answered, right or wrong
              // (a wrong one comes back later, ADR-0011); a worked example,
              // which has nothing to pass, straight away. Until then the way
              // past is the quieter "Skip for now", which leaves it not done.
              forward={
                !isGraded(current) ||
                isDone(current, standing) ||
                (current.itemId in current.content.recall &&
                  answered.has(keyOf(current)))
              }
              last={nextToShow(part, placeOf(current), standing) === endId}
              onNext={() => show(nextToShow(part, placeOf(current), standing))}
            />,
          )}
        </>
      )}
      {!showAll && shown === endId && (
        <PartEnd
          id={endId}
          part={part}
          standing={standing}
          nextPart={nextPart}
          onShow={show}
        />
      )}
    </section>
  )
}

/** The way on from the item on screen, at the foot of its card. */
function Onward({
  forward,
  last,
  onNext,
}: {
  /** True once the item is answered or passed: the lime button. */
  forward: boolean
  /** True when nothing below this item is left to do. */
  last: boolean
  onNext: () => void
}) {
  if (!forward) {
    return (
      <p>
        <button
          type="button"
          onClick={onNext}
          className="text-sm text-muted underline"
        >
          Skip for now
        </button>
      </p>
    )
  }
  return (
    <p>
      {/* Lime is for moving forward (the Momentum design). */}
      <button type="button" onClick={onNext} className={PRIMARY_BUTTON}>
        {last ? 'Finish this part' : 'Next question'}
        <span aria-hidden="true"> →</span>
      </button>
    </p>
  )
}

/**
 * The card that ends a part: how it went, and anything still to do. The way
 * on to the next part is the button right below it, as on every part.
 */
function PartEnd({
  id,
  part,
  standing,
  nextPart,
  onShow,
}: {
  id: string
  part: Part
  standing: Standing
  nextPart?: string
  onShow: (place: string) => void
}) {
  // Only what can be got right counts: a worked example is read, not marked.
  const graded = part.items.filter(isGraded)
  const right = graded.filter((item) => isDone(item, standing)).length
  const left = graded.filter((item) => isToDo(item, standing))
  const optional = graded.length - right - left.length
  const headingId = `${id}-heading`
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={`${CARD} space-y-3`}
    >
      {/* Focusable, so finishing the last item can put keyboard focus here. */}
      <h3 id={headingId} tabIndex={-1} className="text-lg font-semibold">
        {left.length === 0 ? 'Part done' : 'End of this part'}
      </h3>
      <p>
        {standing.states
          ? `You've got ${right} of ${graded.length} right.`
          : // Signed out, or the saved answers couldn't load.
            `You got ${right} of ${graded.length} right on this visit.`}
        {optional > 0 &&
          ` ${optional === 1 ? 'One more is' : `${optional} more are`} optional, from your quick check.`}
      </p>
      {left.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm text-muted">Still to do:</p>
          <ul className="flex flex-wrap gap-2">
            {left.map((item) => (
              <li key={keyOf(item)}>
                <button
                  type="button"
                  onClick={() => onShow(placeOf(item))}
                  className={SECONDARY_BUTTON}
                >
                  Practice {part.start + part.items.indexOf(item) + 1}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {nextPart && (
        <p className="text-sm text-muted">
          The next part, {nextPart}, is the button below.
        </p>
      )}
    </section>
  )
}
