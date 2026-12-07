// @vitest-environment node
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { readTopicBundle, topicFolders } from './topicBundle.ts'

const TOPICS = fileURLToPath(
  new URL('../../../content/topics/', import.meta.url),
)

describe("one topic's questions and exercises, in one piece", () => {
  it("gathers a topic's own files and no other topic's", async () => {
    const bundle = await readTopicBundle(join(TOPICS, 'py.programs-and-print'))
    expect(bundle.topic).toMatchObject({ id: 'py.programs-and-print' })
    expect(bundle.recall.length).toBeGreaterThan(0)
    expect(bundle.recall).toContainEqual(
      expect.objectContaining({ id: 'review-mcq-commas' }),
    )
    const debug = bundle.exercises.find(
      (exercise) => (exercise.file as { id: string }).id === 'debug-boarding',
    )
    expect(debug?.starter).toContain('Print(')
    expect(debug?.tests).toContain('def test_')
    // A Python exercise has no lab files.
    expect(debug).toMatchObject({ shell: '', checks: [] })
  })

  it("says what a lab's checks are for, and never their commands", async () => {
    const bundle = await readTopicBundle(join(TOPICS, 'csa.linux.shell'))
    const lab = bundle.exercises.find(
      (exercise) => (exercise.file as { id: string }).id === 'build-log-report',
    )
    expect(lab?.shell).not.toBe('')
    expect(lab?.checks.length).toBeGreaterThan(0)
    for (const check of lab?.checks ?? []) {
      expect(Object.keys(check).sort()).toEqual(['description', 'id'])
    }
    // A learner reading the app's files mustn't find how a lab is checked.
    expect(JSON.stringify(bundle)).not.toContain('test -d /home/learner/report')
  })

  it("brings the feedback for an exercise's known-wrong solutions", async () => {
    const bundle = await readTopicBundle(join(TOPICS, 'fin.money.compounding'))
    const withFeedback = bundle.exercises.filter(
      (exercise) => exercise.feedback !== null,
    )
    expect(withFeedback.length).toBeGreaterThan(0)
    for (const slip of Object.values(withFeedback[0]?.feedback ?? {})) {
      expect(slip.why).toBeTruthy()
      expect(slip.fingerprint).toMatch(/^[0-9a-f]{14}$/)
    }
  })

  it('reads a topic with nothing written yet', async () => {
    const bundle = await readTopicBundle(join(TOPICS, 'csa.secarch.pqc'))
    expect(bundle).toMatchObject({ recall: [], exercises: [] })
  })

  it('lists every topic, in the same order each time', async () => {
    const ids = await topicFolders(TOPICS)
    expect(ids).toContain('py.variables')
    expect(ids).toContain('csa.secarch.pqc')
    expect(ids).toEqual([...ids].sort())
  })
})
