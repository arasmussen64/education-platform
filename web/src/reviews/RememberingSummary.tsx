import type { ProgressState } from '../progress/useProgress.ts'
import { MIN_REVIEWS, reviewPointsOf } from './personal.ts'
import {
  describeRemembering,
  FEWEST_IN_GROUP,
  FEWEST_REVIEWS,
  type Group,
  percent,
  remembering,
  shareRemembered,
} from './remembering.ts'

/**
 * "Are you remembering?" on the Account page (reviews/remembering.ts): what
 * the review scheduler predicted at each of the learner's reviews, against
 * what happened. It answers "is the spaced review working for me?" from
 * their own history, and changes nothing.
 */
export function RememberingSummary({ progress }: { progress: ProgressState }) {
  return (
    <section aria-labelledby="remembering" className="space-y-3">
      <h2 id="remembering" className="text-xl font-semibold">
        Are you remembering?
      </h2>
      <p className="text-muted">
        Before each review, the app works out the chance that you still remember
        the topic, and it times reviews to land when that chance is about 90%.
        Here is how its predictions compare with what happened. A review counts
        as remembered unless it went badly enough to be rated "Again".
      </p>
      <Figures progress={progress} />
    </section>
  )
}

function Figures({ progress }: { progress: ProgressState }) {
  if (progress.status === 'signed-out') {
    return <p>Sign in to see this: it's worked out from your reviews.</p>
  }
  if (progress.status === 'failed') {
    return (
      <p>Your reviews couldn't load, so this can't be worked out right now.</p>
    )
  }
  if (progress.status !== 'ready') {
    return <p>Working it out from your reviews…</p>
  }
  const { multiplier, reviews: fittedTo } = progress.personalCurve
  const result = remembering(reviewPointsOf(progress.progress), multiplier)
  const sentence = describeRemembering(result, fittedTo >= MIN_REVIEWS)
  // Too few reviews: the sentence says so, and no table is drawn from noise.
  if (result.reviews < FEWEST_REVIEWS) return <p>{sentence}</p>
  return (
    <>
      <p>{sentence}</p>
      <div className="overflow-x-auto">
        <table className="w-full max-w-2xl text-left text-sm">
          <caption className="pb-2 text-left text-muted">
            Your reviews, grouped by the chance the app gave of remembering. In
            each bar, the fill is the share you remembered and the line is what
            the app expected.
          </caption>
          <thead>
            <tr className="border-b border-line-strong">
              <th scope="col" className="py-1 pr-4 font-semibold">
                The app expected
              </th>
              <th scope="col" className="py-1 pr-4 font-semibold">
                Reviews
              </th>
              <th scope="col" className="py-1 pr-4 font-semibold">
                You remembered
              </th>
              {/* The bars repeat the numbers beside them, so a screen
                  reader skips this column. */}
              <td aria-hidden="true" className="w-2/5" />
            </tr>
          </thead>
          <tbody>
            {result.groups.map((group) => (
              <GroupRow key={group.id} group={group} />
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

function GroupRow({ group }: { group: Group }) {
  const enough = group.reviews >= FEWEST_IN_GROUP
  return (
    <tr className="border-b border-line">
      <th scope="row" className="py-2 pr-4 font-normal whitespace-nowrap">
        {group.label}
      </th>
      <td className="py-2 pr-4 tabular-nums">{group.reviews}</td>
      <td className="py-2 pr-4 tabular-nums">{rememberedWords(group)}</td>
      <td aria-hidden="true" className="py-2">
        {enough && (
          <div className="relative h-3 rounded-sm bg-sunken">
            <div
              className="h-full rounded-sm bg-series-1"
              style={{ width: percent(shareRemembered(group)) }}
            />
            {/* What the app expected: a line in the text colour, so it
                shows over the fill and over the empty track. */}
            <div
              className="absolute -top-1 -bottom-1 w-0.5 bg-ink"
              style={{ left: percent(group.expected) }}
            />
          </div>
        )}
      </td>
    </tr>
  )
}

/** "85% (17 of 20)", or the count alone when there are too few to say. */
function rememberedWords(group: Group): string {
  if (group.reviews === 0) return 'None yet'
  const count = `${group.remembered} of ${group.reviews}`
  if (group.reviews < FEWEST_IN_GROUP) return `${count}, too few to say`
  return `${percent(shareRemembered(group))} (${count})`
}
