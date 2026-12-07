// What the build hands the app for one topic (src/tooling/topicBundle.ts
// puts it together; content.ts reads it). Types only, so the app and the
// build can both use them.

/** One exercise's files, as content.ts puts them together. */
export type BundledExercise = {
  /** exercise.yaml. */
  file: unknown
  starter: string
  /** solution.py. */
  solution: string
  /** test_exercise.py. */
  tests: string
  /** A lab's walkthrough, solution.sh. */
  shell: string
  /** What each of a lab's checks is for. Never its command. */
  checks: { id: string; description: string }[]
  /** wrong/feedback.yaml: what to say when a Check fails a known way. */
  feedback: Record<string, { why: string; fingerprint: string }> | null
}

export type TopicBundle = {
  /** The whole topic.yaml. */
  topic: unknown
  /** recall/*.yaml. */
  recall: unknown[]
  exercises: BundledExercise[]
}
