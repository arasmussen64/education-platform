/// <reference types="vitest/config" />
import { execSync } from 'node:child_process'
import { glob, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import mdx from '@mdx-js/rollup'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, normalizePath, type Plugin } from 'vite'
import { parse as parseYaml } from 'yaml'
import { readGlossary } from './src/tooling/glossaryFiles.ts'
import { PYODIDE_PATH } from './src/python/constants.ts'
import { limiter } from './src/tooling/limiter.ts'
import {
  contentTypeOf,
  declaredPackages,
  type Lockfile,
  type PackageFile,
  packageFileBytes,
  packageFiles,
  RUNTIME_FILES,
} from './src/tooling/pythonFiles.ts'
import {
  type GlossaryTerm,
  remarkGlossary,
} from './src/tooling/remarkGlossary.ts'
import { remarkLessonChecks } from './src/tooling/remarkLessonChecks.ts'
import { remarkLessonShape } from './src/tooling/remarkLessonShape.ts'
import { remarkTable } from './src/tooling/remarkTable.ts'
import { readTopicBundle, topicFolders } from './src/tooling/topicBundle.ts'
import { APP_NAME } from './src/config.ts'

// Adds the product name as the page <title>, so the name only ever has to be
// changed in src/config.ts (ADR-0006).
function appTitle(): Plugin {
  return {
    name: 'app-title',
    transformIndexHtml() {
      return [{ tag: 'title', children: APP_NAME, injectTo: 'head' }]
    },
  }
}

// Makes the app installable: the web manifest, the file a phone or a
// browser reads to put the app on a home screen with its own name and icon.
// It's written here, not kept in public/, so the name comes from
// src/config.ts like everywhere else (ADR-0006). The colours are the night
// theme's page colour (src/index.css, --paper), which the icons are drawn on.
const MANIFEST_FILE = 'manifest.webmanifest'
const INSTALL_COLOR = '#111914'

function webManifest(): Plugin {
  const manifest = JSON.stringify(
    {
      name: APP_NAME,
      short_name: APP_NAME,
      description: 'Learn computer science by building, and keep it.',
      start_url: '/',
      scope: '/',
      // Its own window, without the browser's address bar.
      display: 'standalone',
      background_color: INSTALL_COLOR,
      theme_color: INSTALL_COLOR,
      icons: [
        { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
        {
          // "maskable": the system may crop it to its own shape.
          src: '/icons/icon-maskable-512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'maskable',
        },
      ],
    },
    null,
    2,
  )
  return {
    name: 'web-manifest',
    transformIndexHtml() {
      return [
        {
          tag: 'link',
          attrs: { rel: 'manifest', href: `/${MANIFEST_FILE}` },
          injectTo: 'head',
        },
        {
          tag: 'link',
          attrs: {
            rel: 'apple-touch-icon',
            href: '/icons/apple-touch-icon.png',
          },
          injectTo: 'head',
        },
        {
          tag: 'meta',
          attrs: { name: 'theme-color', content: INSTALL_COLOR },
          injectTo: 'head',
        },
      ]
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: MANIFEST_FILE,
        source: manifest,
      })
    },
    configureServer(server) {
      server.middlewares.use(`/${MANIFEST_FILE}`, (_request, response) => {
        response.setHeader('Content-Type', 'application/manifest+json')
        response.end(manifest)
      })
    },
  }
}

// What a topic's outline leaves out: the parts of topic.yaml only the
// topic's own page reads (TopicDetails in src/content/types.ts). The app
// bundles every topic's outline, so these would be downloaded by every
// visitor for every topic.
function topicOutline(topic: unknown): unknown {
  if (typeof topic !== 'object' || topic === null) return topic
  const { objectives, resources, prove, ...outline } = topic as Record<
    string,
    unknown
  >
  void objectives
  void resources
  if (typeof prove !== 'object' || prove === null) return outline
  const { explain, ...checks } = prove as Record<string, unknown>
  void explain
  return { ...outline, prove: checks }
}

// Turns the YAML content files (../content) into plain data while building, so
// the browser never needs a YAML parser. Imported with `?outline`, a
// topic.yaml gives its outline only.
function contentYaml(): Plugin {
  return {
    name: 'content-yaml',
    transform(source, id) {
      const [file, query] = id.split('?')
      if (!file.endsWith('.yaml')) return null
      const parsed: unknown = parseYaml(source)
      const data =
        query?.split('&').includes('outline') === true
          ? topicOutline(parsed)
          : parsed
      return {
        code: `export default ${JSON.stringify(data)}`,
        map: null,
      }
    },
  }
}

// The app imports every exercise's starter, solution and tests, and the
// Python harness, as text (`?raw`): about 1,800 files. Vite's own loader opens
// them all at the same moment while building. Cloudflare's build machine only
// lets one program hold so many files open at once, and on 2026-11-11 the
// content grew past that: the live site's build failed with "EMFILE: too many
// open files". This reads the same files a few at a time instead. What ends
// up in the app is the same.
//
// Build only. The dev server and the tests read a file when a page asks for
// it, so they never open thousands together.
function rawFilesAFewAtATime(): Plugin {
  const aFewAtATime = limiter(32)
  const folders = ['../content/', '../harness/'].map((folder) =>
    normalizePath(fileURLToPath(new URL(folder, import.meta.url))),
  )
  return {
    name: 'raw-files-a-few-at-a-time',
    apply: 'build',
    // Before Vite's own loader, which would otherwise take these files.
    enforce: 'pre',
    async load(id) {
      const [file, query = ''] = id.split('?')
      const isRaw = /(^|&)raw(&|$)/.test(query)
      if (!isRaw || !folders.some((folder) => file.startsWith(folder))) {
        return null
      }
      const text = await aFewAtATime(() => readFile(file, 'utf-8'))
      return {
        code: `export default ${JSON.stringify(text)}`,
        map: { mappings: '' },
        // The file is Python or shell, but what this returns is JavaScript.
        moduleType: 'js',
      }
    },
  }
}

// The skill index (src/followups/skillIndex.ts): every question's and
// exercise's skills, stage, test skills, and kind (a question's type, a
// lab's runtime), gathered from ../content into one
// small module, `virtual:skill-index`. Mistakes coming back, and so Mastered
// (ADR-0011), need only these, so the app needn't download whole topics to
// find them. It reads the same files content.ts loads, a few at a time like
// the raw files above, and src/followups/skillIndex.test.ts checks that it
// matches the full content.
function skillIndex(): Plugin {
  const moduleId = 'virtual:skill-index'
  // The "\0" tells other plugins this module isn't a file (Rollup's custom).
  const resolvedId = `\0${moduleId}`
  const topicsFolder = fileURLToPath(
    new URL('../content/topics/', import.meta.url),
  )
  // Reading some 1,600 files takes about a second, so it starts as soon as
  // the build, dev server or tests start, and the first page to ask for the
  // index doesn't wait for all of it.
  let reading: ReturnType<typeof readSkillIndex> | null = null
  const read = () => (reading ??= readSkillIndex(topicsFolder))
  return {
    name: 'skill-index',
    buildStart() {
      // If it fails, the page that asks for the index says why (load).
      read().catch(() => {})
    },
    resolveId(source) {
      return source === moduleId ? resolvedId : null
    },
    async load(id) {
      if (id !== resolvedId) return null
      try {
        return `export default ${JSON.stringify(await read())}`
      } catch (error) {
        reading = null
        throw error
      }
    },
    configureServer(server) {
      // A question added, changed or removed changes the index, so the dev
      // server builds it again the next time a page asks for it.
      server.watcher.on('all', (_event, file) => {
        if (!file.endsWith('.yaml')) return
        reading = null
        const index = server.moduleGraph.getModuleById(resolvedId)
        if (index) server.moduleGraph.invalidateModule(index)
      })
    },
  }
}

/** The part of a question's or exercise's file that the skill index keeps. */
type IndexedItem = {
  skills: string[]
  stage?: string
  test_skills?: Record<string, string[]>
  /** A question's type (mcq, predict_output...), for answer times. */
  type?: string
  /** "lab" for a lab; left out for Python. */
  runtime?: string
}

/** Every topic's questions and exercises, by topic ID, then item ID. */
async function readSkillIndex(topicsFolder: string) {
  const aFewAtATime = limiter(32)
  const files: string[] = []
  // The same files as content.ts's recallFiles and exerciseFiles.
  for await (const file of glob(
    ['*/recall/*.yaml', '*/exercises/*/exercise.yaml'],
    { cwd: topicsFolder },
  )) {
    files.push(file)
  }
  const items = await Promise.all(
    files.sort().map(async (file) => {
      const text = await aFewAtATime(() =>
        readFile(join(topicsFolder, file), 'utf-8'),
      )
      const data = parseYaml(text) as Partial<IndexedItem> & { id: string }
      // The folder is the topic's ID ("\\" on Windows, "/" elsewhere).
      const [topicId = ''] = file.split(/[\\/]/)
      const item: IndexedItem = { skills: data.skills ?? [] }
      if (data.stage) item.stage = data.stage
      // How long the learner usually takes is worked out by kind of item,
      // so a review can tell a slow right answer (ADR-0009, amended
      // 2026-11-16).
      if (data.type) item.type = data.type
      if (data.runtime === 'lab') item.runtime = 'lab'
      if (Object.keys(data.test_skills ?? {}).length > 0) {
        item.test_skills = data.test_skills
      }
      return { topicId, itemId: data.id, item }
    }),
  )
  const index: Record<string, Record<string, IndexedItem>> = {}
  for (const { topicId, itemId, item } of items) {
    index[topicId] ??= {}
    index[topicId][itemId] = item
  }
  return index
}

// A topic's questions and exercises as one module each,
// `virtual:topic-content/<topic id>` (src/tooling/topicBundle.ts), and
// `virtual:topic-loaders`, the list that says how to download each. Each
// becomes a file of its own in the built app, fetched when its topic opens.
function topicContent(): Plugin {
  const contentPrefix = 'virtual:topic-content/'
  const loadersId = 'virtual:topic-loaders'
  const topicsFolder = fileURLToPath(
    new URL('../content/topics/', import.meta.url),
  )
  const normalizedTopics = normalizePath(topicsFolder)
  // A few files at a time, across every topic being read (see
  // rawFilesAFewAtATime, above).
  const aFewAtATime = limiter(32)
  const read = (path: string) => aFewAtATime(() => readFile(path, 'utf-8'))
  return {
    name: 'topic-content',
    resolveId(source) {
      return source === loadersId || source.startsWith(contentPrefix)
        ? `\0${source}`
        : null
    },
    async load(id) {
      if (id === `\0${loadersId}`) {
        const ids = await topicFolders(topicsFolder)
        const lines = ids.map(
          (topicId) =>
            `${JSON.stringify(topicId)}: () => import(${JSON.stringify(contentPrefix + topicId)}),`,
        )
        return `export default {\n${lines.join('\n')}\n}`
      }
      if (!id.startsWith(`\0${contentPrefix}`)) return null
      const topicId = id.slice(contentPrefix.length + 1)
      const bundle = await readTopicBundle(join(topicsFolder, topicId), read)
      return `export default ${JSON.stringify(bundle)}`
    },
    configureServer(server) {
      // A file of a topic added, changed or removed: the dev server puts
      // that topic together again the next time a page asks for it. A
      // topic added or removed changes the list too.
      server.watcher.on('all', (event, file) => {
        const path = normalizePath(file)
        if (!path.startsWith(normalizedTopics)) return
        const [topicId = '', ...rest] = path
          .slice(normalizedTopics.length)
          .split('/')
        const stale = [`\0${contentPrefix}${topicId}`]
        const listChanged =
          (event === 'add' || event === 'unlink') &&
          rest.join('/') === 'topic.yaml'
        if (listChanged) stale.push(`\0${loadersId}`)
        for (const id of stale) {
          const module = server.moduleGraph.getModuleById(id)
          if (module) server.moduleGraph.invalidateModule(module)
        }
      })
    },
  }
}

// The lessons (../content) and the Python harness (../harness) live outside
// web/, where the dev server doesn't look for new files by itself. Watching
// them means a newly added lesson, question or exercise shows up on the dev
// server straight away, without a restart.
function watchOutsideFolders(): Plugin {
  return {
    name: 'watch-outside-folders',
    configureServer(server) {
      for (const folder of ['../content', '../harness']) {
        server.watcher.add(fileURLToPath(new URL(folder, import.meta.url)))
      }
    },
  }
}

// The glossary (ADR-0026): every ready topic's terms, read once, the first
// time a lesson is compiled, and shared by every lesson after it. The dev
// server keeps what it read, so after changing a glossary.yaml, restart it.
function glossaryLoader(): () => Promise<GlossaryTerm[]> {
  const topicsFolder = fileURLToPath(
    new URL('../content/topics/', import.meta.url),
  )
  let reading: Promise<GlossaryTerm[]> | null = null
  return () => {
    reading ??= readGlossary(topicsFolder).catch((error: unknown) => {
      reading = null
      throw error
    })
    return reading
  }
}

// The browser's Python (Pyodide), served by the site itself at PYODIDE_PATH
// and not by another host: no outside address in the security policy
// (public/_headers), and Python still starts when that host is down. The
// files are about 16 MB and none is in git: the runtime is read out of the
// `pyodide` npm package, and each package a topic declares (ADR-0023) is
// downloaded once and checked against its checksum (src/tooling/
// pythonFiles.ts has the details).
//
// The build copies six files into dist/. The dev server answers the same
// addresses from node_modules. The tests don't come through here: they run
// the npm package in Node directly.
function pythonFiles(): Plugin {
  const pyodideFolder = fileURLToPath(
    new URL('./node_modules/pyodide/', import.meta.url),
  )
  const topicsFolder = fileURLToPath(
    new URL('../content/topics/', import.meta.url),
  )
  // The package files to serve, worked out once: it reads every topic.yaml.
  let listing: Promise<PackageFile[]> | null = null
  const listPackageFiles = () =>
    (listing ??= (async () => {
      const lock = JSON.parse(
        await readFile(join(pyodideFolder, 'pyodide-lock.json'), 'utf-8'),
      ) as Lockfile
      return packageFiles(lock, await declaredPackages(topicsFolder))
    })())

  return {
    name: 'python-files',
    async generateBundle() {
      for (const fileName of RUNTIME_FILES) {
        this.emitFile({
          type: 'asset',
          fileName: PYODIDE_PATH.slice(1) + fileName,
          source: await readFile(join(pyodideFolder, fileName)),
        })
      }
      for (const file of await listPackageFiles()) {
        this.emitFile({
          type: 'asset',
          fileName: PYODIDE_PATH.slice(1) + file.fileName,
          source: await packageFileBytes(pyodideFolder, file),
        })
      }
    },
    configureServer(server) {
      // Added here, it runs before the dev server's own handlers, which
      // would answer an address they don't know with the app's page.
      server.middlewares.use((request, response, next) => {
        const path = (request.url ?? '').split('?')[0]
        if (!path.startsWith(PYODIDE_PATH)) {
          next()
          return
        }
        const fileName = path.slice(PYODIDE_PATH.length)
        const send = (bytes: Uint8Array) => {
          response.setHeader('Content-Type', contentTypeOf(fileName))
          response.end(bytes)
        }
        const serve = async () => {
          // Only the files the build would copy: nothing else in the folder.
          if (RUNTIME_FILES.includes(fileName)) {
            send(await readFile(join(pyodideFolder, fileName)))
            return
          }
          const file = (await listPackageFiles()).find(
            (candidate) => candidate.fileName === fileName,
          )
          if (file) {
            send(await packageFileBytes(pyodideFolder, file))
            return
          }
          response.statusCode = 404
          response.end('Not one of the Python files the site serves.')
        }
        serve().catch(next)
      })
    },
  }
}

// The git commit being built. It's saved with every learner event, so each
// answer can be matched to the exact content it was given (ADR-0008).
function gitCommit(): string {
  try {
    return execSync('git rev-parse HEAD', {
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString()
      .trim()
  } catch {
    // No git: Cloudflare's builds also name the commit in a variable.
    return process.env.WORKERS_CI_COMMIT_SHA ?? 'unknown'
  }
}

// https://vite.dev/config/
export default defineConfig({
  define: {
    // Replaced with the commit wherever the app's code says __CONTENT_BUILD__.
    __CONTENT_BUILD__: JSON.stringify(gitCommit()),
  },
  plugins: [
    // Lessons are MDX: Markdown with components like <Intro> and <Resource>.
    // Each compiled lesson also says which questions it asks with <Check>
    // (ADR-0026), so the practice ladder can leave them out, says how long
    // each stretch between those questions is, so a long lesson can be shown
    // in parts (ADR-0025), and carries the definitions of the glossary terms
    // it uses from other topics.
    {
      enforce: 'pre',
      ...mdx({
        remarkPlugins: [
          // First: it changes how the text is read, not the tree after.
          remarkTable,
          remarkLessonChecks,
          // Before the glossary step, which adds tags around words.
          remarkLessonShape,
          [remarkGlossary, { load: glossaryLoader() }],
        ],
      }),
    },
    react({ include: /\.(mdx|js|jsx|ts|tsx)$/ }),
    tailwindcss(),
    webManifest(),
    contentYaml(),
    topicContent(),
    rawFilesAFewAtATime(),
    skillIndex(),
    pythonFiles(),
    watchOutsideFolders(),
    appTitle(),
  ],
  resolve: {
    // Compiled lessons import React, but they live in ../content, where a
    // normal lookup would never reach web/node_modules. This makes every
    // import of React come from the app's own copy.
    dedupe: ['react', 'react-dom'],
  },
  server: {
    // The app bundles the shared Python harness (../harness) and the
    // content (../content), so the dev server may read the repo root.
    fs: { allow: ['..'] },
  },
  worker: {
    // The Python worker loads Pyodide with a dynamic import(), which needs
    // module workers.
    format: 'es',
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    // Room for the longer waits set in src/test/setup.ts: a test may wait
    // more than once.
    testTimeout: 20_000,
  },
})
