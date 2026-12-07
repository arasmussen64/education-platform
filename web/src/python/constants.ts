/**
 * The Pyodide release the app runs. Keep it in sync with "pyodide" in
 * package.json, which is where its files come from;
 * session.pyodide.test.ts checks that they match.
 */
export const PYODIDE_VERSION = '314.0.7'

/**
 * Where the site serves Pyodide's files from: its own address, never another
 * host (the build copies them there: src/tooling/pythonFiles.ts). The version
 * is in the path, so a file at an address never changes and browsers may keep
 * it for a year (public/_headers); a new release gets a new address.
 */
export const PYODIDE_PATH = `/pyodide/v${PYODIDE_VERSION}/`

/** How long learner code may run before it's stopped (v1 spec, F4). */
export const DEFAULT_TIME_LIMIT_MS = 5000

/**
 * How long loading a topic's packages may take (ADR-0023). NumPy is about
 * three megabytes on first use, and kept by the browser after.
 */
export const PACKAGE_LOAD_TIME_LIMIT_MS = 120_000

/**
 * How long Python gets to stop once it has been asked to (runner.ts). Python
 * looks for the request between its own steps, so a loop answers within a few
 * thousandths of a second. Code that swallows the request, or sits inside one
 * long step, doesn't answer, and after this long the worker is thrown away.
 */
export const INTERRUPT_GRACE_MS = 1000
