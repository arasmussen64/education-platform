// The shapes of the content files, as the app sees them. They mirror
// tools/content_model.py, which is what checks them in CI.
import type { MDXContent } from 'mdx/types'
import type { LessonShape } from '../tooling/remarkLessonShape.ts'

export type TopicStatus = 'planned' | 'draft' | 'ready'

export type Module = {
  id: string
  title: string
  topics: string[]
  checkpoint: string
  /**
   * A capstone: a bigger checkpoint that ends a stage. It comes after this
   * module's own checkpoint and builds on every module before it.
   */
  capstone?: string
}

export type Track = {
  id: string
  title: string
  summary: string
  /** Where the track comes in the app, lowest first. */
  order: number
  modules: Module[]
}

/**
 * A copy of part of a reading, shown inside the app (ADR-0031), with what
 * its licence asks us to say about it.
 */
export type ReadingCopy = {
  /** The copy, in the topic's folder: "readings/<name>.html". */
  file: string
  /** The author or publisher, as the source credits itself. */
  by: string
  license_url: string
  /** The day it was copied, as 2026-11-21. */
  retrieved: string
  /** What was left out or altered. */
  changes: string
  /**
   * How many words the copy has, so the page can say how long the lesson
   * takes without downloading it (ADR-0025, amended 2026-12-06). The
   * validator checks it against the file.
   */
  words: number
  /** Words the source asks to be shown with its text. */
  notice?: string
}

export type Resource = {
  title: string
  url: string
  type: 'video' | 'reading' | 'interactive'
  /** embed: a video that plays in the page, or a reading with `text`. */
  use: 'embed' | 'link'
  license: string
  start?: number
  end?: number
  text?: ReadingCopy
  /**
   * The lesson's own text teaches everything the topic asks for; this page
   * only goes deeper (ADR-0031, step 3). Its time isn't in the topic's.
   */
  optional?: boolean
}

export type Explain = {
  prompt: string
  rubric: { id: string; required: boolean; description: string }[]
  model_answer: string
}

/** Something a topic teaches. Items name the skills they test (ADR-0011). */
export type Skill = { id: string; description: string }

/**
 * One more part of a checkpoint, after its build and debug (ADR-0012,
 * amended 2026-11-11): a build or debug exercise of its own, shown as Part 3,
 * Part 4 and so on.
 */
export type ProvePart = {
  id: string
  /**
   * Fresh versions of it, in other stories: a pass of any counts as the
   * part. topic.yaml may leave this out when there are none.
   */
  versions?: string[]
}

/** A checkpoint's way through for a learner who's stuck (ADR-0012). */
export type Unstuck = {
  /** A solved project like the build, in a different story. */
  example?: string
  /** The build itself, in 3 or 4 partly written steps, with hints. */
  steps: string[]
  /** Fresh versions of the build: the same skills in different stories. */
  versions: string[]
}

/**
 * A topic's outline: what the map, the Today page and the progress sums
 * need to know about every topic, so it's bundled into the app for all of
 * them. The rest of topic.yaml (TopicDetails, below) is read only by the
 * topic's own page and downloads with its lesson.
 */
export type Topic = {
  id: string
  kind: 'topic' | 'checkpoint'
  status: TopicStatus
  title: string
  summary: string
  prerequisites: string[]
  /** Python packages the topic's code imports, loaded on demand (ADR-0023). */
  packages: string[]
  estimated_minutes: number
  rev: number
  practice: string[]
  prove: {
    build?: string
    debug?: string
    /** Checkpoints only: further parts, after the build and the debug. */
    more?: ProvePart[]
  }
  review_pool: string[]
  /**
   * Labs of this topic short enough for a hands-on refresher: a review
   * sometimes asks one in place of a quick question (ADR-0009, amended
   * 2026-11-16). Left out, there are none.
   */
  review_labs?: string[]
  skills: Skill[]
  /** Checkpoints only. */
  unstuck?: Unstuck
}

/**
 * What only a topic's own page reads: by far the heaviest part of
 * topic.yaml (the model answers alone were a quarter of the first
 * download). OUTLINE_LEAVES_OUT in vite.config.ts names the same fields.
 */
export type TopicDetails = {
  objectives: string[]
  resources: Resource[]
  prove: { explain?: Explain }
}

/** A whole topic.yaml: the outline and the details (loadTopicContent). */
export type FullTopic = Topic & TopicDetails

export type McqItem = {
  id: string
  type: 'mcq'
  rev: number
  prompt: string
  choices: string[]
  answer: number
  explanation: string
  skills: string[]
}

export type PredictOutputItem = {
  id: string
  type: 'predict_output'
  rev: number
  prompt: string
  code: string
  expected_output: string
  explanation: string
  skills: string[]
}

/** Scrambled lines of a program to put back in order (ADR-0016). */
export type ParsonsItem = {
  id: string
  type: 'parsons'
  rev: number
  prompt: string
  /** The program's lines in the right order, each with its indentation. */
  lines: string[]
  /** Lines that don't belong, mixed in with the real ones. */
  distractors: string[]
  explanation: string
  skills: string[]
}

/**
 * A shell command over a few small files, and what it prints (ADR-0017).
 * The browser runs nothing: the validator proved the output in real bash.
 */
export type PredictShellItem = {
  id: string
  type: 'predict_shell'
  rev: number
  prompt: string
  /** The files the command sees, by path, with their contents. */
  files: Record<string, string>
  command: string
  expected_output: string
  explanation: string
  skills: string[]
}

/**
 * How close a typed number must be to count as right: within `absolute`
 * either side of the answer (0 means exactly), or within `percent` of it.
 */
export type Tolerance = { absolute: number } | { percent: number }

/** A wrong answer a learner is likely to give, and what went wrong. */
export type EstimateMistake = {
  id: string
  value: number
  /** The wrong sum, over the item's given numbers. */
  working: string
  /** Shown when the learner's answer matches `value`. */
  why: string
}

/**
 * A number the learner works out and types, checked within a tolerance
 * (ADR-0024). The browser works nothing out: the validator proved the
 * answer and every mistake from `given`.
 */
/**
 * The same estimate with other numbers (ADR-0024, amended 2026-12-06),
 * written out in full. Each mistake keeps the item's working and gets the
 * value it gives with these numbers, and words that use them.
 */
export type EstimateVariant = {
  /** Recorded with the answer, so the log says which numbers were asked. */
  id: string
  prompt: string
  given: Record<string, number>
  answer: number
  /**
   * The variant's own sum, for an item whose working is written for its own
   * numbers (ADR-0024, amended 2026-12-12). Left out, the item's is shown.
   */
  working?: string
  /** The item's mistakes, by id and in the same order. */
  mistakes: { id: string; value: number; why: string; working?: string }[]
  explanation: string
}

export type EstimateItem = {
  id: string
  type: 'estimate'
  rev: number
  prompt: string
  /** Shown after the number box, so the learner never types it. */
  unit: string
  answer: number
  tolerance: Tolerance
  /** The numbers the prompt states, by name, as the working uses them. */
  given: Record<string, number>
  /** The sum, over the given names, that gives the answer. */
  working: string
  mistakes: EstimateMistake[]
  explanation: string
  skills: string[]
  /** The day the prompt's prices were read, as YYYY-MM-DD. */
  prices_as_of?: string
  /** The page that shows today's prices. */
  prices_source?: string
  /** "made-up": the prompt's money is invented for the question, not a price. */
  amounts?: 'made-up'
  /** The same question with other numbers, asked in turn on other days. */
  variants?: EstimateVariant[]
}

/**
 * What a typed answer is: a command, whose case matters and which may be
 * typed after a copied "$ " prompt, or text (a term, a value, a phrase),
 * whose case doesn't and which may be typed in quotes (ADR-0027).
 */
export type TypedKind = 'text' | 'command'
export type TypedCase = 'sensitive' | 'insensitive'

/** A wrong answer a learner is likely to type, and what went wrong. */
export type TypedMistake = {
  id: string
  /** One or more ways of typing the same slip. */
  answers: string[]
  /** Shown when what the learner typed matches one of them. */
  why: string
}

/**
 * A short answer the learner types from memory (ADR-0027). It's right when,
 * read the item's way (typed.ts), it's one of the accepted answers.
 */
export type TypedItem = {
  id: string
  type: 'typed'
  rev: number
  prompt: string
  kind: TypedKind
  /** Left out in the file for the kind's own rule (see typed.ts). */
  case?: TypedCase
  /** Every answer that counts. The first is the one the page shows. */
  answers: string[]
  mistakes: TypedMistake[]
  explanation: string
  skills: string[]
}

/**
 * One rung of a diagnostic's ladder (ADR-0021): a few multiple-choice
 * questions, and where to refresh the level until the platform teaches it.
 */
export type DiagnosticLevel = {
  id: string
  title: string
  summary: string
  refresh: Resource
  /** The topic that teaches this level, once it exists. */
  topic?: string
  items: McqItem[]
}

/** A ladder of levels the placement test walks like a track, e.g. math. */
export type Diagnostic = {
  id: string
  title: string
  summary: string
  levels: DiagnosticLevel[]
}

export type RecallItem =
  | McqItem
  | PredictOutputItem
  | ParsonsItem
  | PredictShellItem
  | EstimateItem
  | TypedItem

export type Stage =
  'worked_example' | 'fill_in' | 'write' | 'build' | 'debug' | 'review_code'

export type Step = { label: string; lines: string; note: string }

/**
 * Where an exercise runs: as Python in the browser, or as a lab, a
 * container on the learner's machine checked by tools/labcheck.py
 * (ADR-0018).
 */
export type Runtime = 'python' | 'lab'

/** One check of a lab, as the learner sees it; the command stays in content/. */
export type LabCheck = { id: string; description: string }

/** A known mistake in an exercise: how its Check fails, and what to say. */
export type WrongFeedback = {
  /** The wrong solution's name: "simple-interest". */
  id: string
  /** The code of a Check that fails this way (python/fingerprint.ts). */
  fingerprint: string
  /** Said to the learner: what went wrong, without the fix. */
  why: string
}

export type Exercise = {
  id: string
  stage: Stage
  rev: number
  title: string
  prompt: string
  runtime: Runtime
  time_limit_ms: number
  hints: string[]
  steps: Step[]
  skills: string[]
  /**
   * Checkpoint builds and debugs: the skills each test checks, as
   * "topic/skill", by test name, or by check id for a lab (ADR-0012).
   * Empty for other exercises.
   */
  test_skills: Record<string, string[]>
  /**
   * What to say when a Check fails the way a known-wrong solution does
   * (wrong/feedback.yaml). Empty for most exercises, and for proofs.
   */
  feedback: WrongFeedback[]
  /** A lab's checks, in order. Empty for a Python exercise. */
  checks: LabCheck[]
  /** Empty for exercises that start from a blank file, and for labs. */
  starter: string
  /** The reference solution: Python, or a lab's shell walkthrough. */
  solution: string
  /** The Python tests. Empty for a lab, whose checks are above. */
  tests: string
}

/** A compiled lesson.mdx. Pass it the components its tags use. */
export type LessonComponent = MDXContent

/**
 * What a compiled lesson.mdx module holds: the lesson, and the ids of the
 * practice questions it places with <Check item="…" /> (ADR-0026), which
 * src/tooling/remarkLessonChecks.ts adds while compiling, and how long each
 * stretch of it is (src/tooling/remarkLessonShape.ts).
 */
export type LessonModule = {
  default: LessonComponent
  checks?: string[]
  shape?: LessonShape
}

/** Everything one topic page needs, loaded only when the page opens. */
export type TopicContent = {
  /** The whole topic, details and all: only the page that opens it has it. */
  topic: FullTopic
  Lesson: LessonComponent | null
  /**
   * The practice questions the lesson asks itself, with <Check> (ADR-0026),
   * in lesson order. The practice ladder leaves them out. Empty or missing
   * when the lesson asks none.
   */
  lessonChecks?: string[]
  /**
   * How long each stretch of the lesson is, so a long lesson can be shown in
   * parts (ADR-0025, amended 2026-11-21). Missing: the lesson is one part.
   */
  lessonShape?: LessonShape
  recall: Record<string, RecallItem>
  exercises: Record<string, Exercise>
  /**
   * The topic's readings held as copies (ADR-0031), by file name
   * ("readings/text.html"). Each is downloaded when it's first shown.
   */
  readings?: Record<string, () => Promise<string>>
}
