import { type ComponentType, lazy } from 'react'

/**
 * Every figure the app can draw (ADR-0032): one file each in src/figures,
 * named for the figure ("while-loop.tsx" is `<Figure name="while-loop" />`).
 * Each is downloaded only when a lesson that shows it is opened.
 */
const files = import.meta.glob<{ default: ComponentType }>([
  '../figures/*.tsx',
  '!../figures/*.test.tsx',
])

/** Each figure's drawing, by name. */
export const DRAWINGS: Record<string, ComponentType> = Object.fromEntries(
  Object.entries(files).map(([path, load]) => [
    path.replace(/^.*\/([^/]+)\.tsx$/, '$1'),
    lazy(load),
  ]),
)

/** The names a lesson may use. The content validator reads the same folder. */
export const FIGURE_NAMES = Object.keys(DRAWINGS).sort()
