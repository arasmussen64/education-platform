import { describe, expect, it } from 'vitest'
import { PYODIDE_PATH } from '../python/constants.ts'
import { runningMessage } from './register.ts'

const ORIGIN = 'https://app.example'

describe('what the page tells the service worker', () => {
  it("names the app's own files it loaded, once each, and nothing else", () => {
    const message = runningMessage(
      [
        `${ORIGIN}/assets/index-abc.js`,
        `${ORIGIN}/assets/index-abc.js`,
        `${ORIGIN}/assets/content-def.js`,
        `${ORIGIN}/favicon.svg`,
        'https://db.example/auth/v1/user',
        'https://other.example/assets/evil.js',
      ],
      ORIGIN,
      'build-2',
      'build-1',
    )
    expect(message.files).toEqual([
      '/assets/content-def.js',
      '/assets/index-abc.js',
    ])
    expect(message.python).toBe(PYODIDE_PATH)
  })

  it('says whether this app version is new to the device', () => {
    expect(runningMessage([], ORIGIN, 'build-2', 'build-1').fresh).toBe(true)
    expect(runningMessage([], ORIGIN, 'build-2', null).fresh).toBe(true)
    expect(runningMessage([], ORIGIN, 'build-2', 'build-2').fresh).toBe(false)
  })
})
