// @vitest-environment node
// (This test reads the source file itself, so it needs no browser.)
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'

// A learner can ask their system for less motion. One rule at the end of
// index.css answers for the whole app; this reads the real file, so taking
// the rule out, or a part of it, fails here.
const css = readFileSync(
  fileURLToPath(new URL('../index.css', import.meta.url)),
  'utf-8',
)

test('with reduced motion asked for, nothing eases, animates or glides', () => {
  const rule = css.match(
    /@media \(prefers-reduced-motion: reduce\)\s*\{\s*\*,\s*\*::before,\s*\*::after\s*\{([^}]*)\}/,
  )?.[1]
  expect(rule).toBeDefined()
  // !important, so it beats Tailwind's classes and the code editor's styles.
  expect(rule).toMatch(/transition-duration:\s*0\.01ms !important/)
  expect(rule).toMatch(/animation-duration:\s*0\.01ms !important/)
  expect(rule).toMatch(/animation-iteration-count:\s*1 !important/)
  expect(rule).toMatch(/scroll-behavior:\s*auto !important/)
})

test('the rule is outside every layer, where it wins', () => {
  // Rules in a CSS layer lose to rules outside one, whatever their order.
  const layerEnd = css.lastIndexOf('\n}\n', css.indexOf('.cm-editor.cm-editor'))
  expect(css.indexOf('prefers-reduced-motion: reduce')).toBeGreaterThan(
    layerEnd,
  )
})
