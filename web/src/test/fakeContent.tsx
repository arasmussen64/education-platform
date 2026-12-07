// A small, complete topic for page and component tests. The real content has
// no finished topics yet, and tests shouldn't change when it does.
import type { MDXComponents } from 'mdx/types'
import type { ComponentType, ReactNode } from 'react'
import type {
  EstimateItem,
  Exercise,
  McqItem,
  ParsonsItem,
  PredictOutputItem,
  PredictShellItem,
  FullTopic,
  Topic,
  TopicDetails,
  TopicContent,
  TypedItem,
} from '../content/types.ts'

type Tag = ComponentType<{ children?: ReactNode; index?: number }>

/** Stands in for a compiled lesson.mdx that uses <Intro>, <Resource> and <Recap>. */
function FakeLesson({ components = {} }: { components?: MDXComponents }) {
  const Intro = components.Intro as Tag
  const Resource = components.Resource as Tag
  const Recap = components.Recap as Tag
  return (
    <>
      <Intro>
        <p>Watch how a program prints, one line at a time.</p>
      </Intro>
      <Resource index={0} />
      <Recap>
        <p>print() shows text in the output.</p>
      </Recap>
    </>
  )
}

export function fakeTopic(overrides: Partial<FullTopic> = {}): FullTopic {
  return {
    // A real topic ID, so it has a real place in the track (Module 1).
    id: 'py.values-and-types',
    kind: 'topic',
    status: 'ready',
    title: 'Values and types',
    summary: 'Tell ints, floats and strings apart.',
    prerequisites: ['py.programs-and-print'],
    packages: [],
    estimated_minutes: 30,
    rev: 1,
    objectives: ['Use `type()` to check a value.'],
    resources: [
      {
        title: 'Python values, explained',
        url: 'https://www.youtube.com/watch?v=abc123',
        type: 'video',
        use: 'embed',
        start: 65,
        end: 190,
        license: 'CC BY 4.0',
      },
      {
        title: 'The Python tutorial: numbers',
        url: 'https://docs.python.org/3/tutorial/introduction.html',
        type: 'reading',
        use: 'link',
        license: 'PSF License',
      },
    ],
    practice: [
      'example-hello',
      'mcq-print',
      'predict-print',
      'fill-hello',
      'write-hello',
    ],
    prove: {
      build: 'build-hello',
      debug: 'debug-hello',
      explain: {
        prompt: 'Why is `"5"` different from `5`?',
        rubric: [
          { id: 'types', required: true, description: 'Different types.' },
        ],
        model_answer: 'SECRET MODEL ANSWER',
      },
    },
    review_pool: ['mcq-print'],
    skills: [{ id: 'print-text', description: 'Show text with print' }],
    ...overrides,
  }
}

export function fakeExercise(
  overrides: Partial<Exercise> & Pick<Exercise, 'id' | 'stage'>,
): Exercise {
  return {
    rev: 1,
    title: 'Say hello',
    prompt: 'Print `Hello!`',
    runtime: 'python',
    time_limit_ms: 5000,
    feedback: [],
    hints: [],
    steps: [],
    skills: ['print-text'],
    test_skills: {},
    checks: [],
    starter: '',
    solution: 'print("Hello!")\n',
    tests: 'the tests',
    ...overrides,
  }
}

/** A lab (ADR-0018): a container on the learner's machine, checked by tools/labcheck.py. */
export function fakeLab(
  overrides: Partial<Exercise> & Pick<Exercise, 'id' | 'stage'>,
): Exercise {
  return fakeExercise({
    runtime: 'lab',
    title: 'A report from the logs',
    prompt: 'Make the report in your home folder.',
    checks: [
      { id: 'report-folder', description: 'A report folder exists.' },
      {
        id: 'failed-count',
        description: 'failed-count.txt holds the number of 5xx requests.',
      },
    ],
    solution: 'mkdir -p ~/report\n',
    tests: '',
    ...overrides,
  })
}

export const MCQ: McqItem = {
  id: 'mcq-print',
  type: 'mcq',
  rev: 1,
  prompt: 'What does `print("Hi")` show?',
  choices: ['Hi', '"Hi"', 'print'],
  answer: 0,
  explanation: 'print shows the text without quotes.',
  skills: ['print-text'],
}

export const PREDICT: PredictOutputItem = {
  id: 'predict-print',
  type: 'predict_output',
  rev: 1,
  prompt: 'Read the code carefully.',
  code: 'print("a")\nprint("b")\n',
  expected_output: 'a\nb\n',
  explanation: 'Each print starts a new line.',
  skills: ['print-text'],
}

export const PARSONS: ParsonsItem = {
  id: 'parsons-countdown',
  type: 'parsons',
  rev: 1,
  prompt: 'Put the lines in order so the program prints 3, 2, 1.',
  lines: [
    'count = 3',
    'while count > 0:',
    '    print(count)',
    '    count = count - 1',
  ],
  distractors: ['while count < 0:'],
  explanation:
    'The loop runs while count is above 0, printing before it counts down.',
  skills: ['print-text'],
}

/** A shell item (ADR-0017). Not in the shared recall map, like PARSONS. */
export const PREDICT_SHELL: PredictShellItem = {
  id: 'shell-count',
  type: 'predict_shell',
  rev: 1,
  prompt: 'How many lines mention ada?',
  files: { 'names.txt': 'ada\ngrace\nada\n' },
  command: 'grep -c ada names.txt',
  expected_output: '2\n',
  explanation: '`grep -c` counts the matching lines instead of printing them.',
  skills: ['print-text'],
}

/**
 * An estimate (ADR-0024): a number to work out, within 10%. Not in the
 * shared recall map, like PARSONS.
 */
export const ESTIMATE: EstimateItem = {
  id: 'estimate-cost',
  type: 'estimate',
  rev: 1,
  prompt:
    'A VM costs $0.10 an hour, and its disk $0.02 an hour. Use 730 hours a month. What do the two cost in a month? Within 10% is close enough.',
  unit: 'dollars a month',
  answer: 87.6,
  tolerance: { percent: 10 },
  given: { vm: 0.1, disk: 0.02, hours: 730 },
  working: '(vm + disk) * hours',
  mistakes: [
    {
      id: 'vm-only',
      value: 73,
      working: 'vm * hours',
      why: "That's the VM alone; its disk is billed too.",
    },
    {
      id: 'one-day',
      value: 2.88,
      working: '(vm + disk) * 24',
      why: "That's one day. A month is 730 hours.",
    },
  ],
  explanation: '(0.10 + 0.02) × 730 = 87.60 dollars.',
  skills: ['print-text'],
  prices_as_of: '2026-11-10',
  prices_source: 'https://example.com/prices',
}

/**
 * The estimate with two more sets of numbers (ADR-0024, amended
 * 2026-12-06): three in all, so "Another one" has somewhere to go. Its
 * money is made up, since an item with real prices can't have variants.
 */
export const ESTIMATE_WITH_VARIANTS: EstimateItem = {
  ...ESTIMATE,
  id: 'estimate-cost-sets',
  prices_as_of: undefined,
  prices_source: undefined,
  amounts: 'made-up',
  variants: [
    {
      id: 'b',
      prompt: 'A VM costs $0.20 an hour, and its disk $0.05. 730 hours.',
      given: { vm: 0.2, disk: 0.05, hours: 730 },
      answer: 182.5,
      mistakes: [
        { id: 'vm-only', value: 146, why: 'The VM alone, at $0.20.' },
        { id: 'one-day', value: 6, why: 'One day, at $0.25 an hour.' },
      ],
      explanation: '(0.20 + 0.05) × 730 = 182.50 dollars.',
    },
    {
      id: 'c',
      prompt: 'A VM costs $0.40 an hour, and its disk $0.10. 730 hours.',
      given: { vm: 0.4, disk: 0.1, hours: 730 },
      answer: 365,
      mistakes: [
        { id: 'vm-only', value: 292, why: 'The VM alone, at $0.40.' },
        { id: 'one-day', value: 12, why: 'One day, at $0.50 an hour.' },
      ],
      explanation: '(0.40 + 0.10) × 730 = 365 dollars.',
    },
  ],
}

/**
 * A typed command (ADR-0027), with a known mistake. Not in the shared
 * recall map, like PARSONS.
 */
export const TYPED_COMMAND: TypedItem = {
  id: 'typed-docker-ps',
  type: 'typed',
  rev: 1,
  prompt: 'Which Docker command lists only the containers that are running?',
  kind: 'command',
  answers: ['docker ps', 'docker container ls'],
  mistakes: [
    {
      id: 'every-container',
      answers: ['docker ps -a', 'docker ps --all'],
      why: '`-a` lists every container, stopped ones too.',
    },
  ],
  explanation: '`docker ps` lists the running containers.',
  skills: ['print-text'],
}

/** A typed term (ADR-0027): case doesn't matter, and a slip is forgiven. */
export const TYPED_TERM: TypedItem = {
  id: 'typed-orchestrator',
  type: 'typed',
  rev: 1,
  prompt: 'What is the open-source container orchestrator called?',
  kind: 'text',
  answers: ['Kubernetes', 'K8s'],
  mistakes: [],
  explanation: 'Kubernetes runs containers across many machines.',
  skills: ['print-text'],
}

/**
 * A topic's page content. Given only an outline (a real topic from
 * getTopic), it has no goals, resources or explanation to ask for.
 */
export function fakeContent(
  outline: Topic & Partial<TopicDetails> = fakeTopic(),
): TopicContent {
  const topic: FullTopic = { objectives: [], resources: [], ...outline }
  const exercises = [
    fakeExercise({
      id: 'example-hello',
      stage: 'worked_example',
      steps: [{ label: 'Print it', lines: '1', note: 'print shows text.' }],
    }),
    fakeExercise({ id: 'fill-hello', stage: 'fill_in', starter: 'print(...)' }),
    fakeExercise({ id: 'write-hello', stage: 'write' }),
    fakeExercise({ id: 'build-hello', stage: 'build', title: 'Greet' }),
    fakeExercise({
      id: 'debug-hello',
      stage: 'debug',
      title: 'Fix the greeting',
      starter: 'print("Helo!")',
    }),
  ]
  return {
    topic,
    Lesson: FakeLesson,
    // Copies, so a test that changes them can't affect another test.
    recall: {
      [MCQ.id]: { ...MCQ, skills: [...MCQ.skills] },
      [PREDICT.id]: { ...PREDICT, skills: [...PREDICT.skills] },
    },
    exercises: Object.fromEntries(exercises.map((item) => [item.id, item])),
  }
}

/** What each test of the fake checkpoint's builds and debug checks. */
const RECEIPT_TESTS = {
  test_total: ['py.arithmetic/operators'],
  test_format: ['py.strings-and-input/fstrings'],
}

/**
 * A small, complete checkpoint, with its way through for a learner who's
 * stuck (ADR-0012). Its ID is real, so it has a real place in the track.
 */
export function fakeCheckpointContent(): TopicContent {
  const topic = fakeTopic({
    id: 'py.m1.checkpoint',
    kind: 'checkpoint',
    title: 'Checkpoint 1: receipt calculator',
    summary: 'Read prices, then print a receipt.',
    prerequisites: ['py.arithmetic', 'py.strings-and-input'],
    estimated_minutes: 60,
    objectives: ['Print a formatted receipt.'],
    resources: [],
    practice: [],
    prove: {
      build: 'build-receipt',
      debug: 'debug-tickets',
      explain: {
        prompt: 'How does your receipt program work?',
        rubric: [{ id: 'parts', required: true, description: 'Each part.' }],
        model_answer: 'SECRET MODEL ANSWER',
      },
    },
    review_pool: [],
    skills: [],
    unstuck: {
      example: 'example-shop',
      steps: ['step-read', 'step-work', 'step-print'],
      versions: ['build-split', 'build-fuel'],
    },
  })
  const step = (id: string, title: string) =>
    fakeExercise({
      id,
      stage: 'fill_in',
      title,
      skills: [],
      starter: 'total = ...',
      hints: ['Look at the step before.'],
    })
  const build = (id: string, title: string) =>
    fakeExercise({
      id,
      stage: 'build',
      title,
      skills: [],
      test_skills: RECEIPT_TESTS,
    })
  const exercises = [
    build('build-receipt', 'Receipt'),
    fakeExercise({
      id: 'debug-tickets',
      stage: 'debug',
      title: 'Cinema tickets',
      skills: [],
      starter: 'print("Total: $", 7)',
      test_skills: RECEIPT_TESTS,
    }),
    fakeExercise({
      id: 'example-shop',
      stage: 'worked_example',
      title: 'A shop receipt',
      skills: [],
      steps: [{ label: 'Read the inputs', lines: '1', note: 'Ask first.' }],
    }),
    step('step-read', 'Read the inputs'),
    step('step-work', 'Work out the totals'),
    step('step-print', 'Print the receipt'),
    build('build-split', 'Split the bill'),
    build('build-fuel', 'Fuel for a trip'),
  ]
  return {
    topic,
    Lesson: null,
    recall: {},
    exercises: Object.fromEntries(exercises.map((item) => [item.id, item])),
  }
}
