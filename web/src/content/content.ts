import topicLoaders from 'virtual:topic-loaders'
import type { BundledExercise } from './topicBundleTypes.ts'
import type {
  Diagnostic,
  Exercise,
  FullTopic,
  LessonModule,
  Module,
  RecallItem,
  Topic,
  TopicContent,
  Track,
  Unstuck,
} from './types.ts'

// Vite finds the content files (../content) while building the app. Tracks
// and the topic outlines of the main track are small, so they're bundled
// straight in; lessons, questions and exercises load only when their topic
// page opens.
//
// An outline is topic.yaml without what only the topic's own page reads
// (`?outline`, see contentYaml in vite.config.ts): its model answer and
// marking points, its resources and its goals. Those were most of the
// first download, and come with the topic's questions and exercises instead
// (virtual:topic-loaders, built by the topicContent plugin).
//
// The cloud track's hundreds of outline-only topics would make the first
// download heavier for everyone, so they're left out here and load as one
// piece when the map shows that track or one of its topics opens
// (LAZY_TRACKS, below). Its Modules 1 and 2 have real content, or are being
// written, so their topics are bundled in like the main track's: the Today
// page and the follow-ups only look at bundled topics.

const topicFiles = import.meta.glob<Partial<Topic>>(
  [
    '../../../content/topics/*/topic.yaml',
    '!../../../content/topics/csa.*/topic.yaml',
  ],
  { eager: true, import: 'default', query: '?outline' },
)
const bundledCloudFiles = import.meta.glob<Partial<Topic>>(
  [
    // Modules 1 to 5 and their checkpoints: the cloud track's content so
    // far, written or being written. (`csa.sec.*` is Module 4; the dot after
    // `sec` keeps the later `csa.secarch.*` outlines out.)
    '../../../content/topics/csa.linux.*/topic.yaml',
    '../../../content/topics/csa.m1.checkpoint/topic.yaml',
    '../../../content/topics/csa.hw.*/topic.yaml',
    '../../../content/topics/csa.m2.checkpoint/topic.yaml',
    '../../../content/topics/csa.net.*/topic.yaml',
    '../../../content/topics/csa.m3.checkpoint/topic.yaml',
    '../../../content/topics/csa.sec.*/topic.yaml',
    '../../../content/topics/csa.m4.checkpoint/topic.yaml',
    // Module 5 (`csa.ds.*`) and its checkpoint.
    '../../../content/topics/csa.ds.*/topic.yaml',
    '../../../content/topics/csa.m5.checkpoint/topic.yaml',
  ],
  { eager: true, import: 'default', query: '?outline' },
)

/**
 * Outline-only tracks, by id, each with the module that holds its outlines.
 * To add one: a module like outlines/cloud-solutions-architect.ts, its
 * pattern left out of topicFiles above, and a line here. A lazy track's
 * topics that aren't bundled in must stay unready, because the Today page
 * and the follow-ups only look at the topics bundled in
 * (content.lazy.test.ts checks this).
 */
const LAZY_TRACKS: Record<
  string,
  () => Promise<{ default: Partial<Topic>[] }>
> = {
  'cloud-solutions-architect': () =>
    import('./outlines/cloud-solutions-architect.ts'),
}
const trackFiles = import.meta.glob<Track>('../../../content/tracks/*.yaml', {
  eager: true,
  import: 'default',
})
// The diagnostics the placement test walks (ADR-0021): a few dozen
// questions in all, so they're bundled in.
const diagnosticFiles = import.meta.glob<Diagnostic>(
  '../../../content/diagnostics/*.yaml',
  { eager: true, import: 'default' },
)
// The whole module, not only the lesson: it also says which questions the
// lesson places itself (LessonModule).
const lessonFiles = import.meta.glob<LessonModule>(
  '../../../content/topics/*/lesson.mdx',
)
/** exercise.yaml: the code comes from its own files, and some fields have defaults. */
type Defaulted =
  | 'time_limit_ms'
  | 'hints'
  | 'steps'
  | 'skills'
  | 'test_skills'
  | 'runtime'
  | 'feedback'
type ExerciseFile = Omit<
  Exercise,
  'starter' | 'solution' | 'tests' | 'checks' | Defaulted
> &
  Partial<Pick<Exercise, Defaulted>>
// Readings copied in under their licences (ADR-0031), as text.
const readingFiles = import.meta.glob<string>(
  '../../../content/topics/*/readings/*.html',
  { query: '?raw', import: 'default' },
)
/** Fills in the fields an outline may leave out. */
function withDefaults<Raw extends Partial<Topic>>(raw: Raw): Topic & Raw {
  const topic = {
    prerequisites: [],
    packages: [],
    practice: [],
    prove: {},
    review_pool: [],
    review_labs: [],
    skills: [],
    ...raw,
  } as Topic & Raw
  // A checkpoint being written may leave out parts of its way through.
  const unstuck: Partial<Unstuck> | undefined = raw.unstuck
  if (unstuck) topic.unstuck = { steps: [], versions: [], ...unstuck }
  return topic
}

const TOPICS = [
  ...Object.values(topicFiles),
  ...Object.values(bundledCloudFiles),
].map(withDefaults)
// The topics bundled in, plus those of any lazy track that has been loaded.
const TOPICS_BY_ID = new Map(TOPICS.map((topic) => [topic.id, topic]))
const TRACKS = Object.values(trackFiles).sort((a, b) => a.order - b.order)
const DIAGNOSTICS: Diagnostic[] = Object.values(diagnosticFiles).map(
  (diagnostic) => ({
    ...diagnostic,
    levels: diagnostic.levels.map((level) => ({
      ...level,
      // A diagnostic's questions name no skills: there's no topic to relearn.
      items: level.items.map((item) => ({
        ...item,
        skills: item.skills ?? [],
      })),
    })),
  }),
)

// One download per lazy track, shared by everything that asks for it.
const trackLoads = new Map<string, Promise<void>>()

/**
 * Makes a track's topics available to getTopic. Tracks bundled in are ready
 * at once; a lazy track's outlines download the first time, and a failed
 * download is tried again on the next call.
 */
export function loadTrackTopics(trackId: string): Promise<void> {
  const load = LAZY_TRACKS[trackId]
  if (!load) return Promise.resolve()
  let loading = trackLoads.get(trackId)
  if (!loading) {
    loading = load()
      .then((module) => {
        for (const topic of module.default.map(withDefaults)) {
          TOPICS_BY_ID.set(topic.id, topic)
        }
      })
      .catch((error: unknown) => {
        trackLoads.delete(trackId)
        throw error
      })
    trackLoads.set(trackId, loading)
  }
  return loading
}

/** Whether getTopic can already find a track's topics. */
export function trackTopicsLoaded(trackId: string): boolean {
  if (!LAZY_TRACKS[trackId]) return true
  return topicIdsOf(getTrack(trackId) ?? { modules: [] }).every((id) =>
    TOPICS_BY_ID.has(id),
  )
}

/** Loads the outlines of the track a topic belongs to, if they aren't here yet. */
export async function loadTrackOf(topicId: string): Promise<void> {
  const place = placeOf(topicId)
  if (place) await loadTrackTopics(place.track.id)
}

/** Every learning track, in the order they're shown. */
export function tracks(): Track[] {
  if (TRACKS.length === 0) {
    throw new Error('There is no track in content/tracks.')
  }
  return TRACKS
}

/** The first track, which the map opens on: Python Foundations. */
export function mainTrack(): Track {
  return tracks()[0]
}

export function getTrack(id: string): Track | undefined {
  return TRACKS.find((track) => track.id === id)
}

/** The diagnostics the placement test can walk (ADR-0021), e.g. math. */
export function diagnostics(): Diagnostic[] {
  return DIAGNOSTICS
}

export function getDiagnostic(id: string): Diagnostic | undefined {
  return DIAGNOSTICS.find((diagnostic) => diagnostic.id === id)
}

/** Every topic, checkpoint and capstone in a track, in the track's order. */
export function topicIdsOf(track: Pick<Track, 'modules'>): string[] {
  return track.modules.flatMap((module) => [
    ...module.topics,
    module.checkpoint,
    ...(module.capstone ? [module.capstone] : []),
  ])
}

/** Where a topic sits: its track, its module, and that module's number. */
export type Place = {
  track: Track
  module: Module
  /** 1, 2, … */
  number: number
  /** A capstone comes after its module's own checkpoint. */
  role: 'topic' | 'checkpoint' | 'capstone'
}

/** Finds a topic's place in the given tracks. The app uses placeOf. */
export function placeIn(tracks: Track[], topicId: string): Place | undefined {
  for (const track of tracks) {
    for (const [index, module] of track.modules.entries()) {
      const place = { track, module, number: index + 1 }
      if (module.topics.includes(topicId)) return { ...place, role: 'topic' }
      if (module.checkpoint === topicId) {
        return { ...place, role: 'checkpoint' }
      }
      if (module.capstone === topicId) return { ...place, role: 'capstone' }
    }
  }
  return undefined
}

export function placeOf(topicId: string): Place | undefined {
  return placeIn(tracks(), topicId)
}

/**
 * What the app calls a module's `capstone`: "capstone", or "project" when the
 * topic's id ends in `.project`.
 *
 * A track's spec can plan numbered capstones for later (Finance and Markets
 * has "Capstone 1: value a real company" after Module 6). A smaller project
 * written before then is attached the same way, and calling it a capstone
 * would promise the wrong thing (`fin.m1.project`, 2026-12-07).
 */
export function capstoneWord(topicId: string): 'capstone' | 'project' {
  return topicId.endsWith('.project') ? 'project' : 'capstone'
}

export function getTopic(id: string): Topic | undefined {
  return TOPICS_BY_ID.get(id)
}

/**
 * Whether a topic's lesson and exercises can be opened. Learners see ready
 * topics; the dev server also shows drafts (marked as drafts) so they can be
 * tried while being written.
 */
export function isOpen(topic: Topic): boolean {
  return (
    topic.status === 'ready' ||
    (topic.status === 'draft' && Boolean(import.meta.env.DEV))
  )
}

/** Fills in the fields a question file may leave out. */
function withRecallDefaults(item: RecallItem): RecallItem {
  const skills = item.skills ?? []
  if (item.type === 'parsons') {
    return { ...item, skills, distractors: item.distractors ?? [] }
  }
  if (item.type === 'predict_shell') {
    return { ...item, skills, files: item.files ?? {} }
  }
  if (item.type === 'typed') {
    return { ...item, skills, mistakes: item.mistakes ?? [] }
  }
  return { ...item, skills }
}

function inTopic(path: string, topicId: string): boolean {
  return path.includes(`/topics/${topicId}/`)
}

const NO_FEEDBACK: NonNullable<BundledExercise['feedback']> = {}

/**
 * Loads one topic's lesson, questions and exercises. The questions and
 * exercises come as one download (virtual:topic-loaders), with the rest of
 * topic.yaml; the lesson is another.
 */
export async function loadTopicContent(
  topicId: string,
): Promise<TopicContent | null> {
  const outline = getTopic(topicId)
  if (!outline) return null
  // Asked for now, so it downloads alongside the lesson.
  const bundleLoad = topicLoaders[topicId]?.()

  const lessonLoader = Object.entries(lessonFiles).find(([path]) =>
    inTopic(path, topicId),
  )?.[1]
  const lesson = lessonLoader ? await lessonLoader() : null
  const Lesson = lesson?.default ?? null
  const lessonChecks = lesson?.checks ?? []
  const lessonShape = lesson?.shape
  const bundle = (await bundleLoad)?.default

  const recall: Record<string, RecallItem> = {}
  for (const item of (bundle?.recall ?? []) as RecallItem[]) {
    recall[item.id] = withRecallDefaults(item)
  }

  const exercises: Record<string, Exercise> = {}
  for (const bundled of bundle?.exercises ?? []) {
    const file = bundled.file as ExerciseFile
    const runtime = file.runtime ?? 'python'
    exercises[file.id] = {
      time_limit_ms: 5000,
      hints: [],
      steps: [],
      skills: [],
      test_skills: {},
      ...file,
      runtime,
      checks: bundled.checks,
      starter: bundled.starter,
      solution: runtime === 'lab' ? bundled.shell : bundled.solution,
      tests: bundled.tests,
      feedback: Object.entries(bundled.feedback ?? NO_FEEDBACK).map(
        ([id, slip]) => ({ id, ...slip }),
      ),
    }
  }

  // Named as topic.yaml names them: "readings/<file>".
  const readings: Record<string, () => Promise<string>> = {}
  for (const [path, load] of Object.entries(readingFiles)) {
    if (inTopic(path, topicId)) {
      readings[path.slice(path.indexOf('/readings/') + 1)] = load
    }
  }

  const topic: FullTopic = {
    objectives: [],
    resources: [],
    ...withDefaults({
      ...outline,
      ...(bundle?.topic as Partial<FullTopic> | undefined),
    }),
  }
  return {
    topic,
    Lesson,
    lessonChecks,
    lessonShape,
    recall,
    exercises,
    readings,
  }
}
