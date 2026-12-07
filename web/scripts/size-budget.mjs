// The size budget: fails the build when what every visitor downloads before
// anything shows has grown past a limit. Sizes creep up a few kilobytes a
// change, and nobody notices until the page is slow; this notices.
//
// What's counted is what index.html asks for straight away: its script, the
// files it preloads and its stylesheet, each compressed with gzip as a web
// server would send it. On 2026-12-07 that was about 310 kB (it had been
// about 680 kB before the top-tier plan's item 6).
//
// Run by `npm run build`, after the app is built. To raise a limit, change
// it here, and say why in the pull request.
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'

const DIST = fileURLToPath(new URL('../dist/', import.meta.url))
const KB = 1000

/** Compressed, in kB: what a first visit downloads before anything shows. */
const FIRST_LOAD_LIMIT_KB = 360
/**
 * How many files the built site may hold. Cloudflare's free plan takes
 * 20,000; the site had about 6,000 when every question was a file of its
 * own, and has about 750 now. A jump means something is being split again.
 */
const FILE_LIMIT = 2000

const html = readFileSync(`${DIST}index.html`, 'utf-8')
// Every file of the app that index.html names: /assets/….js and ….css.
const firstLoad = [
  ...html.matchAll(/(?:src|href)="\/(assets\/[^"]+\.(?:js|css))"/g),
]
  .map((match) => match[1])
  .filter((file, index, all) => all.indexOf(file) === index)

const sizes = firstLoad.map((file) => ({
  file,
  kb: gzipSync(readFileSync(DIST + file)).length / KB,
}))
const total = sizes.reduce((sum, { kb }) => sum + kb, 0)
const fileCount = readdirSync(DIST, { recursive: true }).length

console.log('\nFirst download (compressed):')
for (const { file, kb } of sizes) {
  console.log(`  ${kb.toFixed(1).padStart(7)} kB  ${file}`)
}
console.log(
  `  ${total.toFixed(1).padStart(7)} kB  in all (limit ${FIRST_LOAD_LIMIT_KB} kB)`,
)
console.log(`Files in the built site: ${fileCount} (limit ${FILE_LIMIT})\n`)

const problems = []
if (sizes.length === 0) {
  problems.push(
    "index.html names no app files: has the build's layout changed?",
  )
}
if (total > FIRST_LOAD_LIMIT_KB) {
  problems.push(
    `The first download is ${total.toFixed(0)} kB, over the ${FIRST_LOAD_LIMIT_KB} kB limit. ` +
      'Find what grew (the list above), and load it only where it is used.',
  )
}
if (fileCount > FILE_LIMIT) {
  problems.push(
    `The built site has ${fileCount} files, over the limit of ${FILE_LIMIT}.`,
  )
}
if (problems.length > 0) {
  for (const problem of problems) console.error(`Size budget: ${problem}`)
  process.exit(1)
}
