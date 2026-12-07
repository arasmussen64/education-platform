// A test in a real browser: the built app, opened in Chrome, with Python
// really running. Every other test runs in a pretend browser (jsdom), where
// the worker, the editor and Python are each replaced by a stand-in, so
// nothing checked that the three work together. This does.
//
// Run with `npm run test:browser`, after `npm run build`. It serves dist/
// itself on a port of its own, and stops the server when it's done. It
// needs Chrome on the machine (GitHub's runners have it); nothing is
// downloaded. Signed out throughout: it never talks to a database.
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const PORT = 4179
const ORIGIN = `http://localhost:${PORT}`
/** Python is about 13 MB and starts cold here. */
const PYTHON_TIMEOUT_MS = 90_000

const steps = []
/** Names a step, so a failure says where it was. */
async function step(name, run) {
  const started = Date.now()
  try {
    await run()
    steps.push({ name, ok: true, ms: Date.now() - started })
  } catch (error) {
    steps.push({ name, ok: false, ms: Date.now() - started, error })
    throw error
  }
}

const server = await preview({
  root: fileURLToPath(new URL('..', import.meta.url)),
  preview: { port: PORT, strictPort: true },
  logLevel: 'error',
})
const browser = await chromium.launch({ channel: 'chrome' })
let failed = false
try {
  const context = await browser.newContext()
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))

  await step('the playground opens', async () => {
    await page.goto(`${ORIGIN}/playground`)
    await page.getByRole('heading', { name: 'Playground' }).waitFor()
  })

  await step('Run starts Python, asks for input and prints', async () => {
    const section = page.getByRole('region', { name: 'Run anything' })
    await section.getByRole('button', { name: 'Run', exact: true }).click()
    const input = section.getByRole('textbox', { name: 'Program input' })
    await input.waitFor({ timeout: PYTHON_TIMEOUT_MS })
    await input.click()
    await page.keyboard.type('Ada')
    await page.keyboard.press('Enter')
    await section.getByText('Hello, Ada!').waitFor()
  })

  await step('Check fails the unfinished program', async () => {
    const section = page.getByRole('region', { name: 'Try a check' })
    await section.getByRole('button', { name: 'Check', exact: true }).click()
    const results = section.getByRole('region', { name: 'Check results' })
    await results.waitFor({ timeout: PYTHON_TIMEOUT_MS })
    await results.getByText("The check didn't pass yet.").waitFor()
    await results.getByText('Prints the swapped values').waitFor()
  })

  await step('typing a fix in the editor makes Check pass', async () => {
    const section = page.getByRole('region', { name: 'Try a check' })
    // The editor (CodeMirror) is the section's first text box.
    await section.locator('.cm-content').click()
    await page.keyboard.press('ControlOrMeta+A')
    await page.keyboard.type('x = 5\ny = 3\nprint(x)\nprint(y)\n')
    await section.getByRole('button', { name: 'Check', exact: true }).click()
    const results = section.getByRole('region', { name: 'Check results' })
    await results
      .getByText(/all .*passed|passed/i)
      .first()
      .waitFor()
  })

  await step('a topic opens with its lesson and its questions', async () => {
    await page.goto(`${ORIGIN}/topic/py.variables`)
    await page.getByRole('heading', { name: 'Variables', level: 1 }).waitFor()
    await page.getByText('Your place in this topic').waitFor()
  })

  await step('the map shows', async () => {
    await page.goto(`${ORIGIN}/map`)
    await page.getByRole('heading', { name: 'Topic map' }).waitFor()
    await page.getByText('Module 1: First programs').waitFor()
  })

  await step('with no network, the topic opens again', async () => {
    // The service worker has had the visits above to keep the files.
    await page.goto(`${ORIGIN}/topic/py.variables`)
    await page.evaluate(() => navigator.serviceWorker.ready)
    await page.waitForTimeout(6000)
    await context.setOffline(true)
    await page.reload()
    await page.getByRole('heading', { name: 'Variables', level: 1 }).waitFor()
    await context.setOffline(false)
  })

  await step('nothing threw an error along the way', async () => {
    if (errors.length > 0) throw new Error(errors.join('\n'))
  })
} catch {
  failed = true
} finally {
  await browser.close()
  await new Promise((done) => server.httpServer.close(done))
}

console.log('\nIn a real browser:')
for (const { name, ok, ms, error } of steps) {
  console.log(
    `  ${ok ? 'ok  ' : 'FAIL'}  ${name} (${(ms / 1000).toFixed(1)} s)`,
  )
  if (error) console.log(`\n${String(error.stack ?? error)}\n`)
}
process.exit(failed ? 1 : 0)
