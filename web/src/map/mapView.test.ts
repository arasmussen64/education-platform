import { describe, expect, it } from 'vitest'
import { recallMapView, rememberMapView } from './mapView.ts'

/** A stand-in for localStorage that keeps what it's given. */
function fakeStorage() {
  const kept = new Map<string, string>()
  return {
    kept,
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
    removeItem: (key: string) => void kept.delete(key),
  }
}

describe('the remembered view of the map', () => {
  it('is the picture until the learner chooses the list', () => {
    const storage = fakeStorage()
    expect(recallMapView(storage)).toBe('picture')
    rememberMapView('list', storage)
    expect(recallMapView(storage)).toBe('list')
  })

  it('forgets the choice when it goes back to the picture', () => {
    const storage = fakeStorage()
    rememberMapView('list', storage)
    rememberMapView('picture', storage)
    expect(storage.kept.size).toBe(0)
    expect(recallMapView(storage)).toBe('picture')
  })

  it('is the picture when storage is missing, broken, or holds something else', () => {
    expect(recallMapView(null)).toBe('picture')
    const broken = {
      getItem: () => {
        throw new Error('Storage is switched off')
      },
      setItem: () => {
        throw new Error('Storage is full')
      },
      removeItem: () => {},
    }
    expect(recallMapView(broken)).toBe('picture')
    expect(() => rememberMapView('list', broken)).not.toThrow()
    const odd = fakeStorage()
    odd.kept.set('map:view', 'sideways')
    expect(recallMapView(odd)).toBe('picture')
  })
})
