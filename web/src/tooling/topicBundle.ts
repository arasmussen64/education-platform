// One topic's questions and exercises, gathered into one piece while the
// app is built (vite.config.ts, "topic content"). Before, each question and
// each exercise file was a download of its own: a topic page fetched sixty
// or more, and the app's first download carried the list of all six
// thousand. Now a topic is one download and the list has one line a topic.
//
// The lesson and the readings copied in stay apart: a lesson is compiled
// MDX, and a reading downloads only when its part of the lesson shows.
import { glob, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parse as parseYaml } from 'yaml'
import type {
  BundledExercise,
  TopicBundle,
} from '../content/topicBundleTypes.ts'

type ReadFile = (path: string) => Promise<string>

/** Reads a file, or gives `fallback` when there's no such file. */
async function readOr<Fallback>(
  read: ReadFile,
  path: string,
  fallback: Fallback,
): Promise<string | Fallback> {
  try {
    return await read(path)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return fallback
    throw error
  }
}

async function filesIn(folder: string, pattern: string): Promise<string[]> {
  const files: string[] = []
  for await (const file of glob(pattern, { cwd: folder })) files.push(file)
  // The same order on every machine, so two builds of one commit match.
  return files.sort()
}

/**
 * Everything of one topic that its page needs, bar the lesson and readings.
 * `read` reads a file as text: the build passes one that opens only a few
 * files at a time (see rawFilesAFewAtATime in vite.config.ts).
 */
export async function readTopicBundle(
  topicFolder: string,
  read: ReadFile = (path) => readFile(path, 'utf-8'),
): Promise<TopicBundle> {
  const yaml = async (path: string) => parseYaml(await read(path)) as unknown
  const [recallNames, exerciseNames] = await Promise.all([
    filesIn(join(topicFolder, 'recall'), '*.yaml'),
    filesIn(join(topicFolder, 'exercises'), '*/exercise.yaml'),
  ])
  const [topic, recall, exercises] = await Promise.all([
    yaml(join(topicFolder, 'topic.yaml')),
    Promise.all(
      recallNames.map((name) => yaml(join(topicFolder, 'recall', name))),
    ),
    Promise.all(
      exerciseNames.map(async (name): Promise<BundledExercise> => {
        const folder = join(topicFolder, 'exercises', name, '..')
        const text = (file: string) => readOr(read, join(folder, file), '')
        const [file, starter, solution, tests, shell, checks, feedback] =
          await Promise.all([
            yaml(join(folder, 'exercise.yaml')),
            text('starter.py'),
            text('solution.py'),
            text('test_exercise.py'),
            text('solution.sh'),
            readOr(read, join(folder, 'checks.yaml'), null),
            readOr(read, join(folder, 'wrong', 'feedback.yaml'), null),
          ])
        const checkList =
          checks === null
            ? []
            : ((parseYaml(checks) as { checks?: BundledExercise['checks'] })
                .checks ?? [])
        return {
          file,
          starter,
          solution,
          tests,
          shell,
          // The page shows what each check is for; the command stays out
          // of the app altogether.
          checks: checkList.map(({ id, description }) => ({ id, description })),
          feedback:
            feedback === null
              ? null
              : (parseYaml(feedback) as BundledExercise['feedback']),
        }
      }),
    ),
  ])
  return { topic, recall, exercises }
}

/** The topics there are: the folders of content/topics, in order. */
export async function topicFolders(topicsFolder: string): Promise<string[]> {
  const files = await filesIn(topicsFolder, '*/topic.yaml')
  // The folder is the topic's ID ("\\" on Windows, "/" elsewhere).
  return files.map((file) => file.split(/[\\/]/)[0] ?? '').sort()
}
