import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth/useAuth.ts'
import { Markdown } from '../components/Markdown.tsx'
import { usePageTitle } from '../components/usePageTitle.ts'
import {
  BAR_FILL,
  BAR_TRACK,
  BUTTON,
  EYEBROW,
  INLINE_CODE,
  PRIMARY_BUTTON,
  PROGRESS_BAR,
  PROGRESS_FILL,
  SECONDARY_BUTTON,
  STAT_NUMBER,
  TILE,
} from '../components/styles.ts'
import {
  diagnostics,
  getTopic,
  getTrack,
  isOpen,
  placeOf,
  topicIdsOf,
  tracks,
} from '../content/content.ts'
import {
  findFoundations,
  foundationLink,
  foundationsAnchor,
  foundationsTitle,
  prerequisitesInOrder,
  trackFoundations,
} from '../content/foundations.ts'
import type { Topic, Track } from '../content/types.ts'
import { dayOf } from '../days.ts'
import {
  type Card,
  dueCards,
  keyOf,
  skillName,
  whenDue,
} from '../followups/cards.ts'
import { FollowUpCard } from '../followups/FollowUpCard.tsx'
import {
  CORRECT_DAYS_NEEDED,
  type FollowUp,
  topicsToLoad,
} from '../followups/followUps.ts'
import { useTopicContents } from '../followups/useTopicContents.ts'
import {
  formatDuration,
  formatHours,
  nextMilestone,
  type PracticeTime,
  practiceTime,
  practiceTimeByTrack,
} from '../progress/practiceTime.ts'
import {
  describeDiagnosticRecord,
  describeListRecord,
  describeTrackRecord,
} from '../placement/describe.ts'
import { subjectOfDiagnostic } from '../placement/history.ts'
import { usePlacements } from '../placement/usePlacements.ts'
import { recallGuess } from '../nexttime/guesses.ts'
import { countModule, describeModule } from '../progress/modules.ts'
import {
  formatRatio,
  type Pace,
  paced,
  reviewItemMinutes,
  stretches,
  topicPace,
} from '../progress/pace.ts'
import { nextUp, stateOf, type TopicProgress } from '../progress/progress.ts'
import { type ProgressState, useProgress } from '../progress/useProgress.ts'
import {
  describeWeeks,
  type WeeksPractised,
  weeksPractised,
} from '../progress/weeks.ts'
import { MemoryList } from '../reviews/MemoryList.tsx'
import { describeDrop, memoryRows } from '../reviews/memory.ts'
import { ReviewSession } from '../reviews/ReviewSession.tsx'
import { EVENING_LINE, isLateEvening } from '../session/evening.ts'
import { type WelcomeBack, welcomeBack } from '../session/welcomeBack.ts'
import {
  StudyPlanQuestion,
  StudyPlanReminder,
} from '../studyplan/StudyPlanParts.tsx'
import { useStudyPlan } from '../studyplan/useStudyPlan.ts'
import { WelcomeBackPlan } from '../session/WelcomeBackPlan.tsx'
import {
  bundledTopics,
  planSession,
  QUICK_SESSION_PATH,
  quickCount,
  quickPlan,
  reviewMinutes,
  SESSION_PATH,
  type SessionPlan,
} from '../session/sessionPlan.ts'
import {
  type DueReview,
  dueReviews,
  ITEMS_PER_REVIEW,
  reviewsLeftToday,
} from '../reviews/reviews.ts'

// The daily plan (v1 spec, F12), in this order: reviews that are due
// (ADR-0009), mistakes coming back as fresh questions until they're
// relearned (ADR-0011), then the topic to work on.
export function TodayPage() {
  const auth = useAuth()
  usePageTitle('Today')
  // "Sunday, November 22", on the learner's own clock.
  const [day] = useState(() =>
    new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    }),
  )
  return (
    <section className="space-y-10">
      <header className="space-y-2">
        <p className={EYEBROW}>{day}</p>
        <h1 className="text-3xl font-bold sm:text-4xl">Today</h1>
        <p className="max-w-2xl text-base text-muted">
          Reviews first, then mistakes coming back, then your next topic.
        </p>
      </header>
      {auth.status === 'signed-in' && <Plan />}
      {auth.status === 'signed-out' && (
        <p>
          <Link to="/sign-in" className="underline">
            Sign in
          </Link>{' '}
          to see what to revisit today.
        </p>
      )}
      <HowThisWorks />
      <p>
        <Link to="/map" className={`inline-block ${SECONDARY_BUTTON}`}>
          See every topic on the map
        </Link>
      </p>
    </section>
  )
}

/**
 * The explanations the page used to carry in every section, kept in one
 * place and closed until asked for (the owner, 2026-11-22: "cut down the
 * explanations"). The sections above say what to do; this says why.
 */
function HowThisWorks() {
  return (
    <details className="rounded-2xl border border-line bg-card p-4 text-base shadow-card sm:p-5">
      <summary className="cursor-pointer font-semibold">How this works</summary>
      <dl className="mt-3 space-y-3 [&_dd]:text-muted [&_dt]:font-medium">
        <div>
          <dt>The order</dt>
          <dd>
            First the topics due for a review, timed to how fast you forget.
            Then skills you've missed, back as different questions until you've
            got them right on {CORRECT_DAYS_NEEDED} different days. Then the
            topic you're on.
          </dd>
        </div>
        <div>
          <dt>Reviews</dt>
          <dd>
            Each asks two short items, sometimes a lab in place of one. No hints
            here.
          </dd>
        </div>
        <div>
          <dt>Your memory</dt>
          <dd>
            The scheduler asks for a review when a topic's memory is predicted
            to fall to 90%. A review brings a topic back to 100%, and one you
            get right makes it fade more slowly afterwards.
          </dd>
        </div>
        <div>
          <dt>Times at your pace</dt>
          <dd>
            Once you've proven a few topics, the times here are stretched by how
            long those took you against their estimates. That's counted from
            your first answer in each sitting, so reading before it isn't
            included: if anything, the real figure is a little higher.
          </dd>
        </div>
        <div>
          <dt>Practice hours</dt>
          <dd>
            Counting the time spent on answers, Checks and reviews, not time
            with the site open. A week here is seven days up to today.
          </dd>
        </div>
      </dl>
    </details>
  )
}

/**
 * One number of the day's session, big, with its label under it. The
 * sentence above it says the same, so screen readers skip these.
 */
function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-xl bg-sunken px-4 py-3">
      <div className={STAT_NUMBER}>{value}</div>
      <div className="mt-1 text-sm text-ink">{label}</div>
    </div>
  )
}

/**
 * The signed-in learner's plan. The history is read once, for all of it:
 * reviews, mistakes to revisit, next up and practice hours all come from it.
 */
function Plan() {
  // The topics bundled with the app. An outline-only track's topics aren't,
  // and don't need to be: nothing in them can be due or next (content.ts).
  const topics = useMemo(() => bundledTopics(), [])
  const progress = useProgress(topics)
  // Read the clock once, when the page opens.
  const [now] = useState(() => new Date().toISOString())
  // How long topics take this learner, against their estimates
  // (progress/pace.ts), for every time figure on the page.
  const pace = useMemo(
    () =>
      progress.status === 'ready'
        ? topicPace(topics, progress.progress, progress.attempts)
        : null,
    [topics, progress],
  )
  // When and where the learner plans to study, kept on this device.
  const studyPlan = useStudyPlan()
  if (progress.status === 'failed') {
    return <CouldNotLoad what="Your progress" retry={progress.retry} />
  }
  return (
    <>
      <StudyPlanReminder state={studyPlan} />
      {isLateEvening(now) && <p className="text-muted">{EVENING_LINE}</p>}
      <ComingBack topics={topics} progress={progress} now={now} />
      <StartSession topics={topics} progress={progress} now={now} pace={pace} />
      <Reviews topics={topics} progress={progress} now={now} />
      <Revisit progress={progress} />
      <NextUp topics={topics} progress={progress} pace={pace} />
      <Memory topics={topics} progress={progress} now={now} />
      <PracticeHours progress={progress} now={now} />
      <StudyPlanQuestion state={studyPlan} />
    </>
  )
}

/**
 * How well the learned topics are remembered, weakest first (ADR-0030):
 * fixed when the history first loads, like the sections above it, so a
 * review finished on this page doesn't reshuffle it.
 */
function Memory({
  topics,
  progress,
  now,
}: {
  topics: Topic[]
  progress: ProgressState
  now: string
}) {
  const [seen, setSeen] = useState<{
    progress: Map<string, TopicProgress>
    minutes: number
  } | null>(null)
  if (progress.status === 'ready' && seen === null) {
    setSeen({
      progress: progress.progress,
      minutes: ITEMS_PER_REVIEW * reviewItemMinutes(progress.attempts),
    })
  }
  const open = useMemo(() => topics.filter(isOpen), [topics])
  if (seen === null) return null
  return (
    <MemoryList
      topics={open}
      progress={seen.progress}
      now={now}
      minutesPerReview={seen.minutes}
    />
  )
}

/**
 * The welcome-back plan (session/welcomeBack.ts), after a break or when more
 * reviews are due than today's limit: fixed when the history first loads.
 */
function ComingBack({
  topics,
  progress,
  now,
}: {
  topics: Topic[]
  progress: ProgressState
  now: string
}) {
  const [plan, setPlan] = useState<WelcomeBack | null | undefined>(undefined)
  if (progress.status === 'ready' && plan === undefined) {
    setPlan(
      welcomeBack({
        topics: topics.filter(isOpen),
        progress: progress.progress,
        attempts: progress.attempts,
        now,
      }),
    )
  }
  if (!plan) return null
  return <WelcomeBackPlan plan={plan} today={dayOf(now)} />
}

/** "2 reviews", "1 review". */
function count(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`
}

/**
 * The one button that runs the day's work in order (pages/SessionPage.tsx),
 * with a sentence saying what's in it, and the five-minute version for a
 * day with little time. The sections below stay for browsing.
 */
function StartSession({
  topics,
  progress,
  now,
  pace,
}: {
  topics: Topic[]
  progress: ProgressState
  now: string
  pace: Pace | null
}) {
  // Fixed when the history first loads, like the sections below.
  const [plan, setPlan] = useState<SessionPlan | null>(null)
  if (progress.status === 'ready' && plan === null) {
    setPlan(
      planSession({
        topics,
        progress: progress.progress,
        attempts: progress.attempts,
        followUps: progress.followUps,
        now,
      }),
    )
  }
  if (plan === null) return null
  const { reviews, followUps, next } = plan
  const due = [
    reviews.length > 0 && count(reviews.length, 'review', 'reviews'),
    followUps.length > 0 &&
      count(followUps.length, 'mistake coming back', 'mistakes coming back'),
  ].filter(Boolean)
  if (due.length === 0 && !next) return null
  const attempts = progress.status === 'ready' ? progress.attempts : []
  const quick = quickPlan(plan, quickCount(attempts)).reviews.length
  const time = describeTime(
    reviewMinutes(plan, attempts),
    next && paced(next.topic.estimated_minutes, pace),
    stretches(pace),
  )

  let summary: string
  if (due.length === 0) {
    summary = `Nothing to review today, so straight to your next topic, ${next?.topic.title}.`
  } else if (next) {
    summary = `${due.join(' and ')}, then your next topic, ${next.topic.title}.`
  } else {
    summary = `${due.join(' and ')}.`
  }
  // Capitalise the first word ("2 reviews" needs nothing; "Nothing" has it).
  summary = summary.charAt(0).toUpperCase() + summary.slice(1)
  const whereInModule =
    next && progress.status === 'ready'
      ? moduleLine(next.topic.id, progress.progress)
      : null
  // What the first review is there to keep (ADR-0030): the plan's reviews
  // are the most faded first, so the first one is the weakest memory.
  const weakest =
    reviews.length > 0 && progress.status === 'ready'
      ? (memoryRows([reviews[0].topic], progress.progress, now)[0] ?? null)
      : null

  const reviewTime = reviewMinutes(plan, attempts)
  return (
    <section
      aria-labelledby="session"
      className="space-y-4 rounded-3xl border border-line bg-card p-5 shadow-card sm:p-7"
    >
      <h2 id="session" className={EYEBROW}>
        Today's session
      </h2>
      <p className="font-display text-xl leading-snug font-semibold sm:text-2xl">
        {summary} <span className="font-sans text-lg font-normal">{time}</span>
      </p>
      {due.length > 0 && (
        // The sentence above says all of this; the tiles show it at a glance.
        <div aria-hidden="true" className="grid grid-cols-3 gap-3 sm:max-w-lg">
          <Stat
            value={reviews.length}
            label={reviews.length === 1 ? 'review due' : 'reviews due'}
          />
          <Stat
            value={followUps.length}
            label={followUps.length === 1 ? 'mistake back' : 'mistakes back'}
          />
          <Stat
            value={reviewTime}
            label={reviewTime === 1 ? 'minute or so' : 'minutes or so'}
          />
        </div>
      )}
      {weakest && (
        <p className="text-base text-muted">
          The most faded is {weakest.topic.title}, {describeDrop(weakest)}.
        </p>
      )}
      {whereInModule && <p className="text-base text-muted">{whereInModule}</p>}
      {next && <WaitingGuess topic={next.topic} />}
      <div className="pt-1">
        <Link to={SESSION_PATH} className={PRIMARY_BUTTON}>
          Start today's session <span aria-hidden="true">→</span>
        </Link>
      </div>
      {quick > 0 && (
        <p className="text-sm text-muted">
          Short on time or energy?{' '}
          <Link to={QUICK_SESSION_PATH} className="underline">
            Just 5 minutes
          </Link>
          :{' '}
          {quick === 1
            ? 'the one review closest to fading'
            : `the ${quick} reviews closest to fading`}
          , counted in full.
        </p>
      )}
    </section>
  )
}

/**
 * The guess the learner left at the end of an earlier session (ADR-0030,
 * nexttime/), about the topic that's next: the question again, and where
 * its answer is. An open question is a reason to come back.
 */
function WaitingGuess({ topic }: { topic: Topic }) {
  // Read once: it's on this device, and doesn't change while the page is open.
  const [waiting] = useState(() => recallGuess(topic.id))
  if (!waiting) return null
  return (
    <div className="space-y-1 border-l-4 border-muted pl-3">
      <p className="text-sm font-semibold tracking-wide text-muted uppercase">
        Your guess is waiting
      </p>
      <div className="font-medium">
        <Markdown inline>{waiting.question}</Markdown>
      </div>
      <p className="text-sm text-muted">
        You guessed: {waiting.guess}{' '}
        <Link to={`/topic/${topic.id}`} className="underline">
          {waiting.source === 'puzzle'
            ? `See the answer in ${topic.title}`
            : `See how it holds up in ${topic.title}`}
        </Link>
        .
      </p>
    </div>
  )
}

/**
 * "About 6 minutes for those, then about 42 for the new topic at your pace."
 * The reviews' time comes from the learner's own review answers, the
 * topic's from its estimate stretched to their pace (progress/pace.ts).
 */
function describeTime(
  reviews: number,
  topic: number | null,
  atYourPace: boolean,
): string {
  const pace = atYourPace ? ' at your pace' : ''
  const minutes = (n: number) => `${n} ${n === 1 ? 'minute' : 'minutes'}`
  if (reviews > 0 && topic !== null) {
    return `About ${minutes(reviews)} for those, then about ${topic} for the new topic${pace}.`
  }
  if (reviews > 0) return `About ${minutes(reviews)}.`
  if (topic !== null) return `About ${minutes(topic)}${pace}.`
  return ''
}

/**
 * Where the learner stands in the next topic's module (progress/modules.ts):
 * "6 of 8 topics proven in Module 2, …", or a fresh start. Null for a
 * capstone, which stands outside its module.
 */
function moduleLine(
  topicId: string,
  progress: Map<string, TopicProgress>,
): string | null {
  const place = placeOf(topicId)
  if (!place || place.role === 'capstone') return null
  const count = countModule(place.module, progress, canOpen)
  return describeModule(place.number, place.module, count)
}

/** Whether a topic, by ID, is bundled and can be opened. */
function canOpen(topicId: string): boolean {
  const topic = getTopic(topicId)
  return topic !== undefined && isOpen(topic)
}

/** Says what couldn't load, with a button to try again. */
function CouldNotLoad({ what, retry }: { what: string; retry: () => void }) {
  return (
    <div className="space-y-2">
      <p>{what} couldn't load. Check your connection, then try again.</p>
      <button type="button" onClick={retry} className={BUTTON}>
        Try again
      </button>
    </div>
  )
}

/**
 * Deliberate practice so far, on the way to 10,000 hours (the owner's idea;
 * roadmap, Phase 2). Only time spent on answers, Checks and reviews counts,
 * not time with the site open: see progress/practiceTime.ts. The total is
 * one sentence; the milestones are per track, because the 10,000 hours are
 * about mastering one domain (ADR-0019).
 */
function PracticeHours({
  progress,
  now,
}: {
  progress: ProgressState
  now: string
}) {
  if (progress.status !== 'ready') return null
  // Every attempt, from before a track was started over too: the hours
  // happened, and starting a track over doesn't take them back (ADR-0029).
  // Starting everything over does: allAttempts then begins there.
  const all = practiceTime(progress.allAttempts, now)
  const split = practiceTimeByTrack(
    progress.allAttempts,
    now,
    tracks().map((track) => track.id),
    (topicId) => placeOf(topicId)?.track.id,
  )
  const weeks = weeksPractised(progress.allAttempts, dayOf(now))
  const recent =
    all.recentMs === 0
      ? 'none of it in the last 7 days'
      : `${formatDuration(all.recentMs)} of it in the last 7 days`

  return (
    <section aria-labelledby="practice-hours" className="space-y-3">
      <h2 id="practice-hours" className="text-xl font-semibold">
        Practice hours
      </h2>
      {weeks && <Weeks weeks={weeks} />}
      {all.attempts === 0 ? (
        <p className="text-muted">
          Nothing counted yet. Every answer, Check and review you finish adds
          its time here.
        </p>
      ) : (
        <>
          <p>
            <span className={`mb-1 block ${STAT_NUMBER}`}>
              {formatDuration(all.totalMs)}
            </span>{' '}
            of deliberate practice so far, {recent}.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {split.tracks.map(({ trackId, time }) => (
              <TrackHours
                key={trackId}
                title={getTrack(trackId)?.title ?? trackId}
                time={time}
              />
            ))}
            {split.other.attempts > 0 && (
              <TrackHours title="Other" time={split.other} />
            )}
          </div>
        </>
      )}
    </section>
  )
}

/**
 * Consistency, in weeks rather than a daily streak (progress/weeks.ts): a
 * sentence, and a row of marks for the weeks, oldest first.
 */
function Weeks({ weeks }: { weeks: WeeksPractised }) {
  const { summary, note } = describeWeeks(weeks)
  const oldestFirst = [...weeks.byWeek].reverse()
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-3">
        {/* The sentence beside it says the same, so readers skip the marks. */}
        <span
          aria-hidden="true"
          data-testid="week-marks"
          className="flex gap-1"
        >
          {oldestFirst.map((practised, index) => (
            <span
              key={index}
              data-practised={practised}
              className={`h-3.5 w-6 rounded-full border ${
                practised ? PROGRESS_FILL : 'border-line-strong'
              }`}
            />
          ))}
        </span>
        <span>{summary}</span>
      </div>
      {note && <p className="text-sm text-muted">{note}</p>}
    </div>
  )
}

/** One track's practice time and its own next milestone (ADR-0019). */
function TrackHours({ title, time }: { title: string; time: PracticeTime }) {
  const milestone = nextMilestone(time.totalMs)
  const summary =
    time.attempts === 0
      ? 'nothing counted yet'
      : `${formatDuration(time.totalMs)} so far, ${
          time.recentMs === 0 ? 'none' : formatDuration(time.recentMs)
        } in the last 7 days`
  return (
    <div className={`space-y-2 ${TILE}`}>
      <h3 className="font-semibold">
        {title}
        <span className="block font-sans text-sm font-normal text-muted">
          {summary}
        </span>
      </h3>
      {milestone ? (
        <>
          <progress
            className={`h-2 w-full ${PROGRESS_BAR}`}
            max={milestone.hours * 60}
            value={Math.floor(time.totalMs / 60_000)}
            aria-label={`${title}: progress toward ${formatHours(milestone.hours)}`}
          />
          <p className="text-sm text-muted">
            Next milestone: {formatHours(milestone.hours)} (
            {formatDuration(milestone.remainingMs)} to go).
          </p>
        </>
      ) : (
        <p className="text-sm text-muted">
          Past {formatHours(10000)}. The milestones stop here; the practice
          doesn't have to.
        </p>
      )}
    </div>
  )
}

/**
 * The topics due for a review (ADR-0009, F11), most forgotten first, up to
 * what's left of the day's limit: reviews finished earlier today count
 * (ADR-0009, amended 2026-11-11). Each gets a session; finishing one doesn't
 * make it disappear, because the list is fixed when it first loads.
 */
function Reviews({
  topics,
  progress,
  now,
}: {
  topics: Topic[]
  progress: ProgressState
  now: string
}) {
  const [due, setDue] = useState<DueReview[] | null>(null)
  // True when topics are due but the day's reviews are already done.
  const [limitReached, setLimitReached] = useState(false)
  if (progress.status === 'ready' && due === null) {
    const open = topics.filter(isOpen)
    // Reviews done today before a reset still count toward the day's limit.
    const left = reviewsLeftToday(progress.allAttempts, now)
    setDue(dueReviews(open, progress.progress, now, left))
    setLimitReached(
      left === 0 && dueReviews(open, progress.progress, now).length > 0,
    )
  }
  const ids = useMemo(
    () => (due === null ? null : due.map((review) => review.topic.id)),
    [due],
  )
  const loaded = useTopicContents(ids)

  if (progress.status === 'signed-out' || progress.status === 'failed') {
    return null
  }
  const contents = loaded.status === 'ready' ? loaded.contents : null
  return (
    <section aria-labelledby="reviews" className="space-y-4">
      <h2 id="reviews" className="text-xl font-semibold">
        Reviews
      </h2>
      {loaded.status === 'failed' ? (
        <CouldNotLoad what="Your reviews" retry={loaded.retry} />
      ) : due === null || contents === null || progress.status !== 'ready' ? (
        <p className="text-muted">Loading your reviews…</p>
      ) : due.length === 0 ? (
        <p className="text-muted">
          {limitReached
            ? "That's today's reviews done. The rest come back tomorrow, the most forgotten first."
            : 'No reviews due today.'}
        </p>
      ) : (
        <>
          <p className="text-muted">
            {due.length === 1
              ? 'One topic is due for a review.'
              : `${due.length} topics are due for a review, the most forgotten first.`}
          </p>
          {due.map((review) => {
            const content = contents.get(review.topic.id)
            const entry = progress.progress.get(review.topic.id)
            return content && entry ? (
              <ReviewSession
                key={review.topic.id}
                content={content}
                progress={entry}
                attempts={progress.attempts}
                now={now}
                usualTimes={progress.usualTimes}
              />
            ) : null
          })}
        </>
      )}
    </section>
  )
}

/** The states in which a topic has been learned (ADR-0002), for the count. */
const LEARNED_STATES = new Set([
  'learned',
  'mastered',
  'fading',
  'relearning',
  'passed',
])

/**
 * The topic to work on in each track (F12, ADR-0019): the one in progress,
 * or the next Available, with how far along the track is, so a learner on
 * two tracks sees where they stand on both.
 */
function NextUp({
  topics,
  progress,
  pace,
}: {
  topics: Topic[]
  progress: ProgressState
  pace: Pace | null
}) {
  if (progress.status !== 'ready') return null
  const open = new Set(topics.filter(isOpen).map((topic) => topic.id))

  return (
    <section aria-labelledby="next-up" className="space-y-4">
      <h2 id="next-up" className="text-xl font-semibold">
        Next up
      </h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {tracks().map((track) => {
          const own = topicIdsOf(track)
            .map((id) => getTopic(id))
            .filter(
              (topic): topic is Topic =>
                topic !== undefined && open.has(topic.id),
            )
          const learned = own.filter((topic) =>
            LEARNED_STATES.has(stateOf(topic, progress.progress)),
          ).length
          const next = nextUp(own, progress.progress)
          return (
            <div key={track.id} className={`space-y-2 text-base ${TILE}`}>
              <h3 className="flex flex-wrap items-baseline justify-between gap-x-3 font-semibold">
                {track.title}
                <span className="font-sans text-sm font-normal text-muted">
                  {learned} of {own.length} learned
                </span>
              </h3>
              {own.length > 0 && (
                // The count beside the title says the same.
                <div aria-hidden="true" className={BAR_TRACK}>
                  {learned > 0 && (
                    <div
                      className={BAR_FILL}
                      style={{ width: `${(100 * learned) / own.length}%` }}
                    />
                  )}
                </div>
              )}
              {own.length === 0 ? (
                <p className="text-base text-muted">
                  Nothing written here yet.
                </p>
              ) : next ? (
                <p className="text-base">
                  <span className="font-medium">
                    {next.state === 'in-progress' ? 'Continue' : 'Start'}:
                  </span>{' '}
                  <Link
                    to={`/topic/${next.topic.id}`}
                    className="font-semibold underline"
                  >
                    {next.topic.title}
                  </Link>
                  {' · '}
                  <span className="text-muted">{next.topic.summary}</span>
                  <span className="text-sm text-muted">
                    {' · about '}
                    {paced(next.topic.estimated_minutes, pace)} minutes
                    {stretches(pace) && ' at your pace'}
                  </span>
                </p>
              ) : learned === own.length ? (
                <p className="text-muted">
                  You've learned everything written here so far. More is on the
                  way.
                </p>
              ) : (
                <LockedNext
                  track={track}
                  topics={own}
                  progress={progress.progress}
                />
              )}
            </div>
          )
        })}
      </div>
      <PaceNote pace={pace} />
      <PlacementNote progress={progress.progress} />
    </section>
  )
}

/**
 * Why the times above are longer than the authors' estimates, when they
 * are: one plain sentence, and what the measure leaves out.
 */
function PaceNote({ pace }: { pace: Pace | null }) {
  if (!stretches(pace)) return null
  return (
    <p className="text-sm text-muted">
      Topics you've proven took you about {formatRatio(pace.ratio)} their
      estimate, so the times on this page are stretched to match.
    </p>
  )
}

/**
 * A track whose open topics are all locked: what its first one is waiting
 * for. The ML track builds on Python Foundations topics by name, so this is
 * how it reads until those are learned.
 */
function LockedNext({
  track,
  topics,
  progress,
}: {
  track: Track
  topics: Topic[]
  progress: Map<string, TopicProgress>
}) {
  const first = topics.find((topic) => stateOf(topic, progress) === 'locked')
  if (!first) return null
  // Where to start on the way to it, which may be deep in another track,
  // and how far that is, so "once you've learned X" isn't a dead end.
  const toGo = prerequisitesInOrder([first.id]).filter(
    (topic) => !progress.get(topic.id)?.learnedAt,
  )
  const start = nextUp(toGo.filter(isOpen), progress)
  const startTrack = start ? placeOf(start.topic.id)?.track : undefined
  const listing = trackFoundations(track).find((each) =>
    each.topics.some((topic) => topic.id === start?.topic.id),
  )
  if (start && startTrack && startTrack.id !== track.id && listing) {
    const number = track.modules.indexOf(listing.module) + 1
    return (
      <p>
        <span className="font-medium">
          {start.state === 'in-progress' ? 'Continue' : 'Start'}:
        </span>{' '}
        <Link to={foundationLink(start.topic.id, track)} className="underline">
          {start.topic.title}
        </Link>
        <span className="text-muted">
          {' '}
          ({startTrack.title}), on the way to {first.title}: {toGo.length}{' '}
          {toGo.length === 1 ? 'topic' : 'topics'} to go.{' '}
          <Link
            to={`/map/${track.id}#${foundationsAnchor(listing.module)}`}
            className="underline"
          >
            See what Module {number} needs
          </Link>
          .
        </span>
      </p>
    )
  }
  const missing = first.prerequisites
    .filter((id) => !progress.get(id)?.learnedAt)
    .map((id) => getTopic(id))
    .filter((topic) => topic !== undefined)
    .map((topic) => {
      const home = placeOf(topic.id)?.track
      return home && home.id !== track.id
        ? `${topic.title} (${home.title})`
        : topic.title
    })
  return (
    <p className="text-muted">
      <span className="font-medium">Next:</span>{' '}
      <Link to={`/topic/${first.id}`} className="underline">
        {first.title}
      </Link>
      {missing.length > 0 && <>, once you've learned {missing.join(' and ')}</>}
      .
    </p>
  )
}

/**
 * Where the placement test said to start (ADR-0021), or the offer to take
 * it: it's how a learner who knows some of this skips to the right place.
 */
function PlacementNote({
  progress,
}: {
  progress: Map<string, { learnedAt: string | null }>
}) {
  const placements = usePlacements()
  if (placements.status !== 'ready') return null
  const learned = (topicId: string) => Boolean(progress.get(topicId)?.learnedAt)
  const notes = [
    ...tracks().map((track) => {
      const record = placements.latest.get(track.id)
      return record && `${track.title}. ${describeTrackRecord(record, learned)}`
    }),
    // A placement in one foundations list is its own result, under the
    // list's name: it says nothing about a whole track.
    ...[...placements.latest.values()].map((record) => {
      const scope =
        record.list && findFoundations(record.list.track, record.list.module)
      return (
        scope &&
        `${foundationsTitle(scope)}. ${describeListRecord(record, learned)}`
      )
    }),
    ...diagnostics().map((diagnostic) => {
      const record = placements.latest.get(subjectOfDiagnostic(diagnostic.id))
      return (
        record &&
        `${diagnostic.title}. ${describeDiagnosticRecord(record, diagnostic)}`
      )
    }),
  ].filter((note) => note !== undefined)
  if (notes.length === 0) {
    return (
      <p className="text-sm text-muted">
        New here, or know some of this already?{' '}
        <Link to="/placement" className="underline">
          Take the placement test
        </Link>
        : it finds where to start.
      </p>
    )
  }
  return (
    <div className="space-y-1 text-sm text-muted">
      {notes.map((note) => (
        <p key={note}>{note}</p>
      ))}
      <p>
        <Link to="/placement" className="underline">
          Placement test
        </Link>
      </p>
    </div>
  )
}

/**
 * The mistakes coming back today (ADR-0011), and those coming back later.
 * The follow-ups come with the progress; only the topics of today's cards
 * download in full, for their questions.
 */
function Revisit({ progress }: { progress: ProgressState }) {
  // Read the clock once, when the page opens, so "today" stays the same
  // for the whole visit.
  const [today] = useState(() => dayOf(Date.now()))
  // What's due, and so the questions, is fixed when the history first
  // loads. Otherwise answering one would change the card under the
  // learner's eyes.
  const [due, setDue] = useState<FollowUp[] | null>(null)
  if (progress.status === 'ready' && due === null) {
    setDue(progress.followUps.filter((followUp) => followUp.due <= today))
  }
  const ids = useMemo(() => (due === null ? null : topicsToLoad(due)), [due])
  const loaded = useTopicContents(ids)
  const [cards, setCards] = useState<Card[] | null>(null)
  if (
    progress.status === 'ready' &&
    due !== null &&
    loaded.status === 'ready' &&
    cards === null
  ) {
    setCards(dueCards(due, loaded.contents, progress.attempts))
  }

  const failed = loaded.status === 'failed' ? loaded : null
  if (progress.status !== 'ready' || (cards === null && !failed)) {
    return <p className="text-muted">Loading your history…</p>
  }
  const live = new Map(
    progress.followUps.map((followUp) => [keyOf(followUp), followUp]),
  )
  const shown = new Set(
    (cards ?? []).flatMap((card) =>
      card.followUps.map((followUp) => keyOf(followUp)),
    ),
  )
  const later = progress.followUps.filter(
    (followUp) => followUp.due > today && !shown.has(keyOf(followUp)),
  )

  return (
    <>
      <section aria-labelledby="revisit" className="space-y-4">
        <h2 id="revisit" className="text-xl font-semibold">
          Mistakes to revisit
        </h2>
        {cards === null ? (
          // Only when today's questions couldn't load: see above.
          failed && (
            <CouldNotLoad
              what="Today's questions to revisit"
              retry={failed.retry}
            />
          )
        ) : cards.length === 0 ? (
          <p className="text-muted">Nothing to revisit today.</p>
        ) : (
          cards.map((card) => (
            <FollowUpCard
              key={card.key}
              card={card}
              live={live}
              today={today}
            />
          ))
        )}
      </section>
      {later.length > 0 && (
        <section aria-labelledby="later" className="space-y-2">
          <h2 id="later" className="text-xl font-semibold">
            Coming back later
          </h2>
          <ul className={`list-disc space-y-1 pl-6 ${INLINE_CODE}`}>
            {later.map((followUp) => (
              <li key={keyOf(followUp)}>
                <Markdown inline>{skillName(followUp)}</Markdown>{' '}
                <span className="text-sm text-muted">
                  ({getTopic(followUp.topicId)?.title}):{' '}
                  {whenDue(followUp.due, today)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
